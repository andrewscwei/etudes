import clsx from 'clsx'
import { type HTMLAttributes, type Ref, useEffect, useRef, useState } from 'react'
import { Rect } from 'spase'

import { useSizeObserver } from '../hooks/useSizeObserver.js'
import { asClassNameDict } from '../utils/asClassNameDict.js'
import { asStyleDict } from '../utils/asStyleDict.js'

const SPAN_MODIFIER_CLASS_PREFIX = 'span-'

/**
 * A component that lays out its children in a masonry grid.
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
  const bodyRef = useRef<HTMLDivElement>(null)

  const [minWidth, setMinWidth] = useState(NaN)
  const [minHeight, setMinHeight] = useState(NaN)
  const [maxWidth, setMaxWidth] = useState(NaN)
  const [maxHeight, setMaxHeight] = useState(NaN)

  const getCurrentWidth = () => Rect.from(bodyRef.current).width

  const getCurrentHeight = () => Rect.from(bodyRef.current).height

  const repositionChildren = () => {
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
        const top = y + (y === 0 ? 0 : verticalSpacing)

        child.style.left = `calc(${100 / numLanes * colIdx}% - ${horizontalSpacing * (numLanes - 1) / numLanes * colIdx}px + ${horizontalSpacing * colIdx}px)`
        child.style.top = `${top}px`

        for (let j = 0; j < span; j++) {
          lengths[colIdx + j] = top + heights[i]
        }
      })

      const w = getCurrentWidth()
      const h = computeMaxLength(lengths, numLanes)

      setMinWidth(w)
      setMinHeight(h)

      if (!isNaN(h)) rootNode.style.height = `${h}px`

      if (isReversed) {
        for (const child of Array.from(nodes)) {
          if (!(child instanceof HTMLElement)) continue

          child.style.left = `calc(${w}px - ${child.style.left} - ${child.getBoundingClientRect().width}px)`
        }
      }
    } else {
      // Pass 2: Read all widths at once, triggering a single reflow.
      const widths = cells.map(child => Rect.from(child).width)

      // Pass 3: Place cells using the measured widths and write positions
      // only.
      cells.forEach((child, i) => {
        const span = spans[i]
        const [rowIdx, x] = computeNextAvailableLaneAndLengthBySpan(lengths, span)
        const left = x + (x === 0 ? 0 : horizontalSpacing)

        child.style.top = `calc(${100 / numLanes * rowIdx}% - ${verticalSpacing * (numLanes - 1) / numLanes * rowIdx}px + ${verticalSpacing * rowIdx}px)`
        child.style.left = `${left}px`

        for (let j = 0; j < span; j++) {
          lengths[rowIdx + j] = left + widths[i]
        }
      })

      const h = getCurrentHeight()
      const w = computeMaxLength(lengths, numLanes)

      setMinHeight(h)
      setMinWidth(w)

      if (!isNaN(w)) rootNode.style.width = `${w}px`

      if (isReversed) {
        for (const child of Array.from(nodes)) {
          if (!(child instanceof HTMLElement)) continue

          child.style.top = `calc(${h}px - ${child.style.top} - ${child.getBoundingClientRect().height}px)`
        }
      }
    }
  }

  const resizeHandler = (element: HTMLElement) => {
    const maxSize = Rect.size(Rect.from(element))
    const currWidth = getCurrentWidth()
    const currHeight = getCurrentHeight()

    if (minWidth !== currWidth || minHeight !== currHeight || maxSize.width !== maxWidth || maxSize.height !== maxHeight) {
      repositionChildren()
      setMaxWidth(maxSize.width)
      setMaxHeight(maxSize.height)
    }
  }

  useSizeObserver(bodyRef, resizeHandler)

  useEffect(() => {
    const imageSources = extractImageSources(bodyRef.current?.innerHTML)

    if (imageSources.length === 0) return repositionChildren()

    const numImages = imageSources.length

    for (let i = 0; i < numImages; i++) {
      const src = imageSources[i]
      const image = new Image()
      image.src = src
      image.onload = () => repositionChildren()
    }
  }, [children])

  const fixedClassNames = getFixedClassNames({ orientation })
  const fixedStyles = getFixedStyles({ minHeight, minWidth, orientation })

  return (
    <div
      {...props}
      className={clsx(className, fixedClassNames.root)}
      ref={ref}
      role='grid'
    >
      <div ref={bodyRef} style={fixedStyles.body}>
        {children}
      </div>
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
     */
    horizontalSpacing?: number

    /**
     * Number of lanes in the grid. A lane is a single row if the orientation is
     * horizontal, or a single column if the orientation is vertical.
     */
    lanes?: number

    /**
     * Orientation of the grid, either horizontal or vertical.
     */
    orientation?: Orientation

    /**
     * Vertical spacing between items in the grid.
     */
    verticalSpacing?: number

    /**
     * Specifies if the order of the lanes is reversed, so that the first lane
     * is placed at the right (if the orientation is vertical) or at the bottom
     * (if the orientation is horizontal) instead. Items still stack from the
     * top (or the left) within each lane.
     */
    isReversed?: boolean
  } & Omit<HTMLAttributes<HTMLDivElement>, 'role'>
}

// #region Styles

function getFixedClassNames({ orientation = 'horizontal' }) {
  return asClassNameDict({
    root: clsx(orientation),
  })
}

function getFixedStyles({ minHeight = NaN, minWidth = NaN, orientation = 'horizontal' }) {
  return asStyleDict({
    body: {
      height: orientation === 'horizontal' ? '100%' : 'auto',
      minHeight: orientation === 'vertical' && !isNaN(minHeight) ? `${minHeight}px` : '',
      minWidth: orientation === 'horizontal' && !isNaN(minWidth) ? `${minWidth}px` : '',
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
 * Computes the span value of an element from its classes.
 *
 * @param element The HTML element.
 * @param numLanes Total number of lanes.
 *
 * @returns The computed span value that is clamped between 1 and max number of
 *          lanes.
 */
function computeSpan(element: HTMLElement, numLanes: number): number {
  const classList = element.classList

  for (const c of Array.from(classList)) {
    if (c.startsWith(SPAN_MODIFIER_CLASS_PREFIX)) {
      const span = parseFloat(c.replace(SPAN_MODIFIER_CLASS_PREFIX, ''))
      if (!isNaN(span)) return Math.min(Math.max(span, 1), numLanes)
    }
  }

  return 1
}

/**
 * Scans an HTML string and returns all the image sources.
 *
 * @param htmlString The HTML string.
 *
 * @returns The image sources.
 */
function extractImageSources(htmlString?: string): string[] {
  if (!htmlString) return []

  const regexImg = /<img.*?src=(["'])(.*?)\1/g
  const regexSrc = /<img.*?src=(["'])(.*?)\1/
  const imageTags = regexImg.exec(htmlString) ?? []

  const out: string[] = []

  for (const tag of imageTags) {
    const src = regexSrc.exec(tag)?.[2]

    if (!src) continue

    out.push(src)
  }

  return out
}

// #endregion

// #region Development

if (process.env.NODE_ENV === 'development') {
  MasonryGrid.displayName = 'MasonryGrid'
}

// #endregion
