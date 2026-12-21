import { Children, createContext, type HTMLAttributes, type MouseEvent, type PointerEvent, type ReactNode, type Ref, type RefObject, use, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Point, Rect } from 'spase'

import { useDrag } from '../hooks/useDrag.js'
import { useInterval } from '../hooks/useInterval.js'
import { useLatest } from '../hooks/useLatest.js'
import { useMergedRef } from '../hooks/useMergedRef.js'
import { useSwipeTracker } from '../hooks/useSwipeTracker.js'
import { asComponentDict } from '../utils/asComponentDict.js'
import { asStyleDict } from '../utils/asStyleDict.js'
import { styles } from '../utils/styles.js'
import { Styled } from './Styled.js'

const AUTO_SCROLL_TIMEOUT_MS = 1000

/**
 * A carousel component that displays a list of items in a natively scrollable
 * view.
 *   - Items are the children of {@link ScrollableCarousel.Content}
 *   - Each item is wrapped in a {@link ScrollableCarousel.Item}
 *
 * ```tsx
 * <ScrollableCarousel>
 *   <ScrollableCarousel.Viewport/> // Scroll container
 *   <ScrollableCarousel.Content>{...items}</ScrollableCarousel.Content>
 *   <ScrollableCarousel.Item/>     // Wrapper template, rendered once per item
 * </ScrollableCarousel>
 * ```
 *
 * Notable features:
 *   - Supports horizontal and vertical orientations.
 *   - Supports auto-advancing to the next item after a specified interval.
 *   - Supports auto-snapping to each item when scrolling.
 *   - Supports swiping (touch or mouse) to advance to the adjacent item.
 *   - Supports tracking item exposure (0-1) to determine how much of the
 *     current item is visible in the viewport.
 *
 * @exports ScrollableCarousel.Content Component holding all items.
 * @exports ScrollableCarousel.Item Component wrapping each item.
 * @exports ScrollableCarousel.Viewport Component for the scroll container.
 * @exports ScrollableCarousel.useItem Hook for reading the current item's
 *                                     index, exposure and active state from
 *                                     within an item's subtree.
 */
export function ScrollableCarousel({
  ref,
  autoAdvanceInterval = 0,
  children,
  dragSpeed = 1.0,
  index = 0,
  orientation = 'horizontal',
  isDragEnabled = true,
  shouldTrackExposure = false,
  onAutoAdvancePause,
  onAutoAdvanceResume,
  onIndexChange,
  ...props
}: ScrollableCarousel.Props) {
  const components = asComponentDict(children, {
    content: ScrollableCarousel.Content,
    item: ScrollableCarousel.Item,
    viewport: ScrollableCarousel.Viewport,
  })

  const items = Children.toArray(components.content?.props.children)
  const itemCount = items.length

  const [exposures, setExposures] = useState<number[] | undefined>()
  const [isPointerDown, setIsPointerDown] = useState(false)

  const prevIndexRef = useRef<number>(undefined)
  const viewportRef = useRef<HTMLDivElement>(null)
  const pointerDownPositionRef = useRef<Point.Point>(undefined)
  const pointerUpPositionRef = useRef<Point.Point>(undefined)
  const autoScrollTimeoutRef = useRef<NodeJS.Timeout>(undefined)
  const dragAccumulatorRef = useRef(Point.zero)
  const dragStartIndexRef = useRef(index)
  const isDragTickingRef = useRef(false)
  const isScrollTickingRef = useRef(false)
  const swipeTracker = useSwipeTracker()
  const onAutoAdvanceResumeRef = useLatest(onAutoAdvanceResume)
  const onAutoAdvancePauseRef = useLatest(onAutoAdvancePause)
  const onIndexChangeRef = useLatest(onIndexChange)

  const shouldAutoAdvance = autoAdvanceInterval > 0

  const unlockScrollEffect = useCallback(() => {
    if (autoScrollTimeoutRef.current === undefined) return

    clearTimeout(autoScrollTimeoutRef.current)

    autoScrollTimeoutRef.current = undefined
  }, [])

  const lockScrollEffect = useCallback(() => {
    unlockScrollEffect()

    autoScrollTimeoutRef.current = setTimeout(() => {
      clearTimeout(autoScrollTimeoutRef.current)
      autoScrollTimeoutRef.current = undefined
    }, AUTO_SCROLL_TIMEOUT_MS)
  }, [unlockScrollEffect])

  const normalizeScrollPosition = useCallback((targetIndex = index) => {
    scrollToIndex(viewportRef, targetIndex, orientation)

    // Lock scroll effect temporarily to prevent activating intermediate indexes
    // while auto-scrolling.
    lockScrollEffect()
  }, [index, lockScrollEffect, orientation])

  const updateExposures = useCallback(() => {
    setExposures(getItemExposures(viewportRef, orientation))
  }, [orientation])

  const handlePointerDown = useCallback((event: PointerEvent) => {
    if (event.pointerType === 'touch') return

    pointerDownPositionRef.current = Point.make(event.clientX, event.clientY)

    setIsPointerDown(true)
  }, [])

  const handlePointerUp = useCallback((event: PointerEvent) => {
    if (event.pointerType === 'touch') return

    pointerUpPositionRef.current = Point.make(event.clientX, event.clientY)

    const { velocity, isSwipe } = swipeTracker.release()
    const targetIndex = isSwipe ? getSwipeTargetIndex(index, dragStartIndexRef.current, velocity, itemCount) : index

    if (targetIndex !== index) {
      prevIndexRef.current = targetIndex

      onIndexChangeRef.current?.(targetIndex)
    }

    normalizeScrollPosition(targetIndex)

    setIsPointerDown(false)
  }, [index, itemCount, normalizeScrollPosition, onIndexChangeRef, swipeTracker])

  const clickHandler = useCallback((event: MouseEvent) => {
    // Prevent click event from propagating if the pointer was moved enough to
    // be considered a drag.
    const downPosition = pointerDownPositionRef.current
    const upPosition = pointerUpPositionRef.current

    if (!downPosition || !upPosition) return

    const threshold = 5
    const delta = Point.subtract(downPosition, upPosition)

    if (Math.abs(delta.x) > threshold || Math.abs(delta.y) > threshold) {
      event.stopPropagation()
    }

    pointerDownPositionRef.current = undefined
    pointerUpPositionRef.current = undefined
  }, [])

  const handleInterval = useCallback(() => {
    const nextIndex = (index + itemCount + 1) % itemCount

    onIndexChangeRef.current?.(nextIndex)
  }, [index, itemCount, onIndexChangeRef])

  const handleDragStart = useCallback((startPosition: Point.Point) => {
    dragStartIndexRef.current = index
    swipeTracker.reset(orientation === 'horizontal' ? startPosition.x : startPosition.y)
  }, [index, orientation, swipeTracker])

  const handleDrag = useCallback(({ x, y }: Point.Point, currentPosition: Point.Point) => {
    const viewport = viewportRef.current
    if (!viewport) return

    swipeTracker.add(orientation === 'horizontal' ? currentPosition.x : currentPosition.y)

    dragAccumulatorRef.current = Point.make(
      dragAccumulatorRef.current.x + x,
      dragAccumulatorRef.current.y + y,
    )

    if (isDragTickingRef.current) return

    unlockScrollEffect()

    isDragTickingRef.current = true

    requestAnimationFrame(() => {
      const accumulated = dragAccumulatorRef.current
      dragAccumulatorRef.current = Point.zero

      switch (orientation) {
        case 'horizontal':
          viewport.scrollLeft -= accumulated.x * dragSpeed
          break
        case 'vertical':
          viewport.scrollTop -= accumulated.y * dragSpeed
          break
        default:
          console.error(`[etudes::ScrollableCarousel] Unsupported orientation: ${orientation}`)
      }

      isDragTickingRef.current = false
    })
  }, [dragSpeed, orientation, swipeTracker, unlockScrollEffect])

  const handleScroll = useCallback(() => {
    const viewport = viewportRef.current
    if (!viewport || isScrollTickingRef.current) return

    isScrollTickingRef.current = true

    requestAnimationFrame(() => {
      if (shouldTrackExposure) {
        updateExposures()
      }

      const isAutoScrolling = autoScrollTimeoutRef.current !== undefined

      if (!isAutoScrolling) {
        const newIndex = orientation === 'horizontal'
          ? Math.round(viewport.scrollLeft / viewport.clientWidth)
          : Math.round(viewport.scrollTop / viewport.clientHeight)

        const clampedIndex = Math.max(0, Math.min(itemCount - 1, newIndex))

        if (clampedIndex !== index) {
          // Set previous index before emitting index change event to
          // differentiate between index change from scroll vs from prop.
          prevIndexRef.current = clampedIndex

          onIndexChangeRef.current?.(clampedIndex)
        }
      }

      isScrollTickingRef.current = false
    })
  }, [index, itemCount, onIndexChangeRef, orientation, shouldTrackExposure, updateExposures])

  const setDragRef = useDrag({
    pointerTypes: ['mouse'],
    isEnabled: isDragEnabled && itemCount > 1,
    onDragMove: handleDrag,
    onDragStart: handleDragStart,
  })

  const setViewportRef = useMergedRef(viewportRef, setDragRef)

  const { start: restartAutoAdvance } = useInterval(autoAdvanceInterval, handleInterval, {
    isEnabled: !isPointerDown,
  })

  useEffect(() => {
    if (autoAdvanceInterval > 0) {
      restartAutoAdvance()
    }
  }, [autoAdvanceInterval, index, restartAutoAdvance])

  useLayoutEffect(() => {
    if (!shouldAutoAdvance) return

    if (isPointerDown) {
      onAutoAdvancePauseRef.current?.()
    } else {
      onAutoAdvanceResumeRef.current?.()
    }
  }, [isPointerDown, onAutoAdvancePauseRef, onAutoAdvanceResumeRef, shouldAutoAdvance])

  useLayoutEffect(() => {
    const viewport = viewportRef.current
    if (!viewport) return

    const isInitialRender = prevIndexRef.current === undefined
    const isIndexModifiedFromManualScrolling = prevIndexRef.current === index

    viewport.addEventListener('scroll', handleScroll)

    if (shouldTrackExposure) {
      updateExposures()
    }

    if (!isIndexModifiedFromManualScrolling) {
      prevIndexRef.current = index

      if (!isInitialRender) {
        onIndexChangeRef.current?.(index)
        normalizeScrollPosition()
      }
    }

    return () => {
      viewport.removeEventListener('scroll', handleScroll)
    }
  }, [handleScroll, index, normalizeScrollPosition, onIndexChangeRef, shouldTrackExposure, updateExposures])

  const fixedStyles = getFixedStyles({ orientation, scrollSnapEnabled: !isPointerDown })

  return (
    <div
      {...props}
      ref={ref}
      role='region'
      onClick={clickHandler}
      onPointerCancel={handlePointerUp}
      onPointerDown={handlePointerDown}
      onPointerLeave={handlePointerUp}
      onPointerUp={handlePointerUp}
    >
      <Styled
        ref={setViewportRef}
        style={styles(fixedStyles.viewport)}
        element={components.viewport ?? <ScrollableCarousel.Viewport/>}
      >
        {items.map((child, idx) => {
          const key = (child as any).key ?? idx
          const exposure = shouldTrackExposure ? exposures?.[idx] : undefined
          const isActive = idx === index

          return (
            <ScrollableCarousel.ItemContext
              key={key}
              value={{ exposure, index: idx, isActive }}
            >
              <Styled
                style={styles(fixedStyles.itemContainer)}
                aria-hidden={!isActive}
                element={components.item ?? <ScrollableCarousel.Item/>}
              >
                {child}
              </Styled>
            </ScrollableCarousel.ItemContext>
          )
        })}
      </Styled>
    </div>
  )
}

export namespace ScrollableCarousel {
  /**
   * Type describing the orientation of {@link ScrollableCarousel}.
   */
  export type Orientation = 'horizontal' | 'vertical'

  /**
   * Type describing the props of {@link ScrollableCarousel}.
   */
  export type Props = {
    /**
     * Reference to the root element.
     */
    ref?: Ref<HTMLDivElement>

    /**
     * Current item index.
     *
     * @default 0
     */
    index?: number

    /**
     * The interval in milliseconds to wait before automatically advancing to
     * the next item (auto loops).
     *
     * @default 0
     */
    autoAdvanceInterval?: number

    /**
     * Whether the carousel is draggable.
     *
     * @default true
     */
    isDragEnabled?: boolean

    /**
     * Orientation of the carousel.
     *
     * @default 'horizontal'
     */
    orientation?: Orientation

    /**
     * The drag speed multiplier. Higher values result in faster dragging. This
     * is only applicable when dragging with a non-touch pointer (e.g. mouse).
     *
     * @default 1
     */
    dragSpeed?: number

    /**
     * Whether to track item exposure (0-1, 0 meaning the item is fully scrolled
     * out of view, 1 meaning the item is fully scrolled into view).
     *
     * @default false
     */
    shouldTrackExposure?: boolean

    /**
     * Handler invoked when auto advance pauses. This is invoked only when
     * {@link autoAdvanceInterval} is greater than 0.
     */
    onAutoAdvancePause?: () => void

    /**
     * Handler invoked when auto advance resumes. This is invoked only when
     * {@link autoAdvanceInterval} is greater than 0.
     */
    onAutoAdvanceResume?: () => void

    /**
     * Handler invoked when the item index changes.
     *
     * @param index The item index.
     */
    onIndexChange?: (index: number) => void
  } & Omit<HTMLAttributes<HTMLDivElement>, 'onClick' | 'onPointerCancel' | 'onPointerDown' | 'onPointerLeave' | 'onPointerUp' | 'role'>

  /**
   * Type describing the value provided by {@link ItemContext} for each item.
   */
  export type ItemContextValue = {
    exposure: number | undefined
    index: number
    isActive: boolean
  }

  /**
   * Context providing the current item's `index`, `exposure`, and `isActive`
   * state to each item in the carousel.
   */
  export const ItemContext = createContext<ItemContextValue | undefined>(undefined)

  /**
   * Component for the scroll container of a {@link ScrollableCarousel}.
   */
  export const Viewport = ({ children, ...props }: HTMLAttributes<HTMLDivElement>) => (
    <div {...props}>{children}</div>
  )

  /**
   * Component holding all items of a {@link ScrollableCarousel}. Each child
   * becomes one item. This component does not render an element of its own.
   */
  export const Content = ({ children }: { children?: ReactNode }) => children

  /**
   * Component wrapping each item in a {@link ScrollableCarousel}.
   */
  export const Item = ({ children, ...props }: HTMLAttributes<HTMLDivElement>) => (
    <div {...props}>{children}</div>
  )

  /**
   * Hook for reading the current item's `index`, `exposure` (`undefined` unless
   * `shouldTrackExposure` is enabled), and `isActive` state from within a
   * {@link ScrollableCarousel} item's subtree.
   *
   * @throws Error if the hook is called outside of a
   *         `ScrollableCarousel.Content` subtree.
   */
  export function useItem(): ItemContextValue {
    const ctx = use(ItemContext)
    if (!ctx) throw Error('[etudes::ScrollableCarousel] useItem is called outside of a ScrollableCarousel.Content subtree')

    return ctx
  }
}

// #region Styles

function getFixedStyles({ orientation = 'horizontal', scrollSnapEnabled = false }) {
  return asStyleDict({
    itemContainer: {
      flex: '0 0 auto',
      height: '100%',
      overflow: 'hidden',
      scrollSnapAlign: 'center',
      width: '100%',
    },
    viewport: {
      alignItems: 'center',
      display: 'flex',
      height: '100%',
      justifyContent: 'flex-start',
      scrollSnapStop: 'always',
      userSelect: scrollSnapEnabled ? 'auto' : 'none',
      WebkitOverflowScrolling: 'touch',
      width: '100%',
      ...orientation === 'horizontal' ? {
        flexDirection: 'row',
        overflowX: 'scroll',
        overflowY: 'hidden',
        scrollSnapType: scrollSnapEnabled ? 'x mandatory' : 'none',
      } : {
        flexDirection: 'column',
        overflowX: 'hidden',
        overflowY: 'scroll',
        scrollSnapType: scrollSnapEnabled ? 'y mandatory' : 'none',
      },
    },
  })
}

// #endregion

// #region Utilities

function scrollToIndex(ref: RefObject<HTMLDivElement | null>, index: number, orientation: ScrollableCarousel.Orientation) {
  const viewport = ref?.current
  if (!viewport) return

  const top = orientation === 'horizontal' ? 0 : viewport.clientHeight * index
  const left = orientation === 'horizontal' ? viewport.clientWidth * index : 0

  if (viewport.scrollTop === top && viewport.scrollLeft === left) return

  viewport.scrollTo({ behavior: 'smooth', left, top })
}

/**
 * Computes the index to settle on after a swipe: one item from where the drag
 * started, in the swipe direction, unless scrolling has already moved past it.
 *
 * @param index The current index.
 * @param startIndex The index when the drag started.
 * @param velocity The release velocity along the swipe axis. Negative values
 *                 advance to the next item.
 * @param itemCount The total number of items.
 *
 * @returns The target index, clamped to the range of items.
 */
function getSwipeTargetIndex(index: number, startIndex: number, velocity: number, itemCount: number) {
  const target = velocity < 0
    ? Math.max(index, startIndex + 1)
    : Math.min(index, startIndex - 1)

  return Math.max(0, Math.min(itemCount - 1, target))
}

function getItemExposures(ref: RefObject<HTMLDivElement | null>, orientation: ScrollableCarousel.Orientation) {
  const viewport = ref?.current
  if (!viewport) return undefined

  const exposures = []

  for (let i = 0; i < viewport.children.length; i++) {
    exposures.push(getItemExposureAt(i, ref, orientation))
  }

  return exposures
}

function getItemExposureAt(idx: number, ref: RefObject<HTMLDivElement | null>, orientation: ScrollableCarousel.Orientation) {
  const viewport = ref?.current
  const child = viewport?.children[idx]
  if (!child) return 0

  const intersection = Rect.intersecting(child, viewport)

  switch (orientation) {
    case 'horizontal':
      return Math.max(0, Math.min(1, Math.round((intersection.width / viewport.clientWidth + Number.EPSILON) * 1000) / 1000))
    case 'vertical':
      return Math.max(0, Math.min(1, Math.round((intersection.height / viewport.clientHeight + Number.EPSILON) * 1000) / 1000))
    default:
      console.error(`[etudes::ScrollableCarousel] Unsupported orientation: ${orientation}`)
      return NaN
  }
}

// #endregion

// #region Development

if (process.env.NODE_ENV === 'development') {
  ScrollableCarousel.displayName = 'ScrollableCarousel'
  ScrollableCarousel.Viewport.displayName = 'ScrollableCarousel.Viewport'
  ScrollableCarousel.Content.displayName = 'ScrollableCarousel.Content'
  ScrollableCarousel.Item.displayName = 'ScrollableCarousel.Item'
}

// #endregion
