import clsx from 'clsx'
import { Children, createContext, type HTMLAttributes, type Ref, use, useCallback, useLayoutEffect, useRef } from 'react'
import { Rect } from 'spase'

import { asClassNameDict } from '../utils/asClassNameDict.js'
import { asComponentDict } from '../utils/asComponentDict.js'
import { asStyleDict } from '../utils/asStyleDict.js'
import { Styled } from './Styled.js'

const SPAN_MODIFIER_CLASS_PREFIX = 'span-'

/**
 * A component that lays out items in a masonry grid, in horizontal or vertical
 * orientation.
 *   - Items are the children of {@link MasonryGrid.Content}
 *   - Each item is wrapped in a {@link MasonryGrid.Item}, which is sized along
 *     the lane axis and positioned by the grid
 *   - An item spans multiple lanes with a `span-<n>` class, on either the item
 *     or its wrapper
 *
 * ```tsx
 * <MasonryGrid>
 *   <MasonryGrid.Content>{...items}</MasonryGrid.Content> // Holds the items
 *   <MasonryGrid.Item/> // Wrapper template, rendered once per item
 * </MasonryGrid>
 * ```
 *
 * @exports MasonryGrid.Content Component holding all items.
 * @exports MasonryGrid.Item Component wrapping each item.
 * @exports MasonryGrid.useItem Hook for reading the current item's index from
 *                              within an item's subtree.
 */
export function MasonryGrid({
  className,
  ref,
  children,
  horizontalSpacing = 0,
  lanes = 3,
  orientation = 'vertical',
  verticalSpacing = 0,
  isReversed = false,
  ...props
}: MasonryGrid.Props) {
  const components = asComponentDict(children, {
    content: MasonryGrid.Content,
    item: MasonryGrid.Item,
  })

  const items = Children.toArray(components.content?.props.children)
  const bodyRef = useRef<HTMLDivElement>(null)

  const layoutChildren = useCallback(() => {
    const rootNode = bodyRef.current
    if (!rootNode) return

    const nodes = rootNode.children
    const numLanes = lanes

    if (numLanes <= 0) {
      console.error('[etudes::MasonryGrid] You must specify a minimum of 1 lane(s) (a.k.a. row(s) for horizontal orientation, column(s) for vertical orientation) for a MasonryGrid instance')

      return
    }

    const lengths: number[] = [...new Array(numLanes)].map(() => 0)
    const cells = Array.from(nodes).filter(child => child instanceof HTMLElement)
    const spans = cells.map(child => computeSpan(child, lanes))

    // Pass 1: Write sizes along the lane axis only. These depend on span alone,
    // so no reads are needed yet.
    cells.forEach((child, i) => {
      const span = spans[i]

      child.role = 'gridcell'
      child.style.position = 'absolute'
      child.style.width = orientation === 'vertical' ? `calc(${100 / numLanes * span}% - ${horizontalSpacing * (numLanes - 1) / numLanes * span}px + ${horizontalSpacing * (span - 1)}px)` : ''
      child.style.height = orientation === 'horizontal' ? `calc(${100 / numLanes * span}% - ${verticalSpacing * (numLanes - 1) / numLanes * span}px + ${verticalSpacing * (span - 1)}px)` : ''
    })

    if (orientation === 'vertical') {
      // Pass 2: Read all heights at once, triggering a single reflow.
      const heights = cells.map(child => Rect.from(child).height)

      // Pass 3: Place cells using the measured heights and write positions
      // only.
      cells.forEach((child, i) => {
        const span = spans[i]
        const [colIdx, y] = computeNextAvailableLaneAndLengthBySpan(lengths, span)
        const laneIdx = isReversed ? numLanes - colIdx - span : colIdx
        const top = y + (y === 0 ? 0 : verticalSpacing)

        child.style.left = `calc(${100 / numLanes * laneIdx}% - ${horizontalSpacing * (numLanes - 1) / numLanes * laneIdx}px + ${horizontalSpacing * laneIdx}px)`
        child.style.top = `${top}px`

        for (let j = 0; j < span; j++) {
          lengths[colIdx + j] = top + heights[i]
        }
      })

      const h = computeMaxLength(lengths, numLanes)

      if (!isNaN(h)) rootNode.style.height = `${h}px`
    } else {
      // Pass 2: Read all widths at once, triggering a single reflow.
      const widths = cells.map(child => Rect.from(child).width)

      // Pass 3: Place cells using the measured widths and write positions
      // only.
      cells.forEach((child, i) => {
        const span = spans[i]
        const [rowIdx, x] = computeNextAvailableLaneAndLengthBySpan(lengths, span)
        const laneIdx = isReversed ? numLanes - rowIdx - span : rowIdx
        const left = x + (x === 0 ? 0 : horizontalSpacing)

        child.style.top = `calc(${100 / numLanes * laneIdx}% - ${verticalSpacing * (numLanes - 1) / numLanes * laneIdx}px + ${verticalSpacing * laneIdx}px)`
        child.style.left = `${left}px`

        for (let j = 0; j < span; j++) {
          lengths[rowIdx + j] = left + widths[i]
        }
      })

      const w = computeMaxLength(lengths, numLanes)

      if (!isNaN(w)) rootNode.style.width = `${w}px`
    }
  }, [horizontalSpacing, isReversed, lanes, orientation, verticalSpacing])

  useLayoutEffect(() => {
    const rootNode = bodyRef.current
    if (!rootNode) return

    let frameId = 0

    const observer = new ResizeObserver(() => {
      if (frameId) return

      frameId = requestAnimationFrame(() => {
        frameId = 0
        layoutChildren()
      })
    })

    for (const child of Array.from(rootNode.children)) {
      observer.observe(child)
    }

    layoutChildren()

    return () => {
      cancelAnimationFrame(frameId)
      observer.disconnect()
    }
  }, [children, layoutChildren])

  const fixedClassNames = getFixedClassNames({ orientation })
  const fixedStyles = getFixedStyles({ orientation })

  return (
    <div
      {...props}
      className={clsx(className, fixedClassNames.root)}
      ref={ref}
      role='grid'
    >
      <Styled
        ref={bodyRef}
        style={fixedStyles.body}
        element={components.content ?? <MasonryGrid.Content/>}
      >
        {items.map((child, idx) => (
          <MasonryGrid.ItemContext
            key={(child as any).key ?? idx}
            value={{ index: idx }}
          >
            <Styled element={components.item ?? <MasonryGrid.Item/>}>
              {child}
            </Styled>
          </MasonryGrid.ItemContext>
        ))}
      </Styled>
    </div>
  )
}

export namespace MasonryGrid {
  /**
   * Type describing the orientation of {@link MasonryGrid}.
   */
  export type Orientation = 'horizontal' | 'vertical'

  /**
   * Type describing the props of {@link MasonryGrid}.
   */
  export type Props = {
    /**
     * Reference to the root element.
     */
    ref?: Ref<HTMLDivElement>

    /**
     * Horizontal spacing between items in the grid.
     *
     * @default 0
     */
    horizontalSpacing?: number

    /**
     * Number of lanes in the grid. A lane is a single row if the orientation is
     * horizontal, or a single column if the orientation is vertical.
     *
     * @default 3
     */
    lanes?: number

    /**
     * Orientation of the grid, either horizontal or vertical.
     *
     * @default 'vertical'
     */
    orientation?: Orientation

    /**
     * Vertical spacing between items in the grid.
     *
     * @default 0
     */
    verticalSpacing?: number

    /**
     * Specifies if the order of the lanes is reversed, so that the first lane
     * is placed at the right (if the orientation is vertical) or at the bottom
     * (if the orientation is horizontal) instead. Items still stack from the
     * top (or the left) within each lane.
     *
     * @default false
     */
    isReversed?: boolean
  } & Omit<HTMLAttributes<HTMLDivElement>, 'role'>

  /**
   * Type describing the value provided by {@link ItemContext} for each item.
   */
  export type ItemContextValue = {
    index: number
  }

  /**
   * Context providing the current item's `index` to each item in the grid.
   */
  export const ItemContext = createContext<ItemContextValue | undefined>(undefined)

  /**
   * Component holding all items of a {@link MasonryGrid}. Each child becomes
   * one item.
   */
  export const Content = ({ children, ...props }: HTMLAttributes<HTMLDivElement>) => (
    <div {...props}>{children}</div>
  )

  /**
   * Component wrapping each item in a {@link MasonryGrid}.
   */
  export const Item = ({ children, ...props }: HTMLAttributes<HTMLDivElement>) => (
    <div {...props}>{children}</div>
  )

  /**
   * Hook for reading the current item's `index` from within a
   * {@link MasonryGrid} item's subtree.
   *
   * @throws Error if the hook is called outside of a `MasonryGrid.Content`
   *         subtree.
   */
  export function useItem(): ItemContextValue {
    const ctx = use(ItemContext)
    if (!ctx) throw Error('[etudes::MasonryGrid] useItem is called outside of a MasonryGrid.Content subtree')

    return ctx
  }
}

// #region Styles

function getFixedClassNames({ orientation = 'horizontal' }) {
  return asClassNameDict({
    root: clsx(orientation),
  })
}

function getFixedStyles({ orientation = 'horizontal' }) {
  return asStyleDict({
    body: {
      height: orientation === 'horizontal' ? '100%' : 'auto',
      padding: '0',
      width: orientation === 'horizontal' ? 'auto' : '100%',
    },
  })
}

// #endregion

// #region Utilities

/**
 * Computes the index and length of the next available lane for a specific span
 * value, based on a provided array of existing lane lengths.
 *
 * @param currentLengths An array of the current lane lengths.
 * @param span The span value of the item to be inserted into the grid, and to
 *             be used to evaluate the next available lane.
 *
 * @returns An array consisting of the computed lane index and its to-be length
 *          if a new item were to be placed in it.
 */
function computeNextAvailableLaneAndLengthBySpan(currentLengths: number[], span: number): [number, number] {
  const numLanes = currentLengths.length

  let laneIdx = NaN
  let minLength = Infinity

  for (let i = 0; i < numLanes; i++) {
    const length = currentLengths[i]
    const isShorter = length < minLength
    const isEligibleLane = i + span <= numLanes
    let hasRoomInSubsequentLanes = true

    for (let j = 1; j < span; j++) {
      if (currentLengths[i + j] > length) {
        hasRoomInSubsequentLanes = false
      }
    }

    if (isShorter && isEligibleLane && hasRoomInSubsequentLanes) {
      laneIdx = i
      minLength = length
    }
  }

  if (isNaN(laneIdx)) {
    return [0, computeMaxLength(currentLengths, span)]
  } else {
    return [laneIdx, minLength]
  }
}

/**
 * A helper function that computes the max lane length of an array of lane
 * lengths. Only the first n = `numLanes` lanes are inspected.
 *
 * @param lengths An array of lane lengths.
 * @param numLanes The number of lanes to inspect, starting from the first.
 *                 Any non-numerical values will be ignored and return value
 *                 will be based on all lanes. A `numLanes` value will be
 *                 clamped between 1 and the maximum length of the array of
 *                 lane lengths.
 *
 * @returns The max lane length.
 */
function computeMaxLength(lengths: number[], numLanes?: number): number {
  let arr = lengths

  if (numLanes !== undefined && numLanes !== null && !isNaN(numLanes)) {
    arr = arr.slice(0, Math.max(1, Math.min(numLanes, lengths.length)))
  }

  return arr.reduce((out, curr, _) => curr > out ? curr : out, 0)
}

/**
 * Computes the span value of an item wrapper from its classes, falling back to
 * the classes of the item inside it.
 *
 * @param element The item wrapper element.
 * @param numLanes Total number of lanes.
 *
 * @returns The computed span value that is clamped between 1 and max number of
 *          lanes.
 */
function computeSpan(element: HTMLElement, numLanes: number): number {
  const span = parseSpan(element) ?? (element.firstElementChild ? parseSpan(element.firstElementChild) : undefined)

  return span === undefined ? 1 : Math.min(Math.max(span, 1), numLanes)
}

function parseSpan(element: Element): number | undefined {
  for (const c of Array.from(element.classList)) {
    if (c.startsWith(SPAN_MODIFIER_CLASS_PREFIX)) {
      const span = parseFloat(c.replace(SPAN_MODIFIER_CLASS_PREFIX, ''))
      if (!isNaN(span)) return span
    }
  }

  return undefined
}

// #endregion

// #region Development

if (process.env.NODE_ENV === 'development') {
  MasonryGrid.displayName = 'MasonryGrid'
  MasonryGrid.Content.displayName = 'MasonryGrid.Content'
  MasonryGrid.Item.displayName = 'MasonryGrid.Item'
}

// #endregion
