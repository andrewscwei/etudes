import { type HTMLAttributes, type MouseEvent, type Ref, useEffect, useRef } from 'react'

import { useLatest } from '../hooks/useLatest.js'
import { useSwipeTracker } from '../hooks/useSwipeTracker.js'

/**
 * An {@link HTMLDivElement} container that detects swipe gestures.
 */
export function SwipeRegion({
  ref,
  children,
  threshold = 0.4,
  isEnabled = true,
  onSwipeDown,
  onSwipeLeft,
  onSwipeRight,
  onSwipeUp,
  ...props
}: SwipeRegion.Props) {
  const isTrackingRef = useRef(false)
  const xTracker = useSwipeTracker({ velocityThreshold: threshold })
  const yTracker = useSwipeTracker({ velocityThreshold: threshold })

  const handleDragStart = (x: number, y: number) => {
    if (isNaN(x) || isNaN(y)) return handleDragCancel()

    isTrackingRef.current = true

    xTracker.reset(x)
    yTracker.reset(y)
  }

  const handleDragMove = (x: number, y: number) => {
    if (!isTrackingRef.current) return

    xTracker.add(x)
    yTracker.add(y)
  }

  const handleDragEnd = () => {
    if (!isTrackingRef.current) return

    isTrackingRef.current = false

    const horizontal = xTracker.release()
    const vertical = yTracker.release()

    if (!isEnabled) return

    // The axis with the higher release velocity determines the direction.
    if (Math.abs(horizontal.velocity) > Math.abs(vertical.velocity)) {
      if (!horizontal.isSwipe) return

      if (horizontal.velocity > 0) {
        onSwipeRight?.()
      } else {
        onSwipeLeft?.()
      }
    } else if (Math.abs(vertical.velocity) > Math.abs(horizontal.velocity)) {
      if (!vertical.isSwipe) return

      if (vertical.velocity > 0) {
        onSwipeDown?.()
      } else {
        onSwipeUp?.()
      }
    }
  }

  const handleDragCancel = () => {
    isTrackingRef.current = false

    xTracker.clear()
    yTracker.clear()
  }

  const handleDragMoveRef = useLatest(handleDragMove)
  const handleDragEndRef = useLatest(handleDragEnd)
  const removeWindowListenersRef = useRef<() => void>(undefined)

  // Track the mouse on the window so a swipe that started in the region is
  // still recognized when the mouse moves or is released outside of it.
  const handleMouseDown = (event: MouseEvent) => {
    handleDragStart(event.clientX, event.clientY)

    removeWindowListenersRef.current?.()

    const mouseMoveHandler = (e: globalThis.MouseEvent) => handleDragMoveRef.current(e.clientX, e.clientY)
    const mouseUpHandler = () => {
      removeWindowListenersRef.current?.()
      handleDragEndRef.current()
    }

    window.addEventListener('mousemove', mouseMoveHandler)
    window.addEventListener('mouseup', mouseUpHandler)

    removeWindowListenersRef.current = () => {
      window.removeEventListener('mousemove', mouseMoveHandler)
      window.removeEventListener('mouseup', mouseUpHandler)
      removeWindowListenersRef.current = undefined
    }
  }

  useEffect(() => () => removeWindowListenersRef.current?.(), [])

  return (
    <div
      {...props}
      ref={ref}
      onMouseDown={handleMouseDown}
      onTouchEnd={() => handleDragEnd()}
      onTouchMove={event => handleDragMove(event.targetTouches[0].clientX, event.targetTouches[0].clientY)}
      onTouchStart={event => handleDragStart(event.targetTouches[0].clientX, event.targetTouches[0].clientY)}
    >
      {children}
    </div>
  )
}

export namespace SwipeRegion {
  /**
   * Type describing the props of {@link SwipeRegion}.
   */
  export type Props = {
    /**
     * Reference to the root element.
     */
    ref?: Ref<HTMLDivElement>

    /**
     * Specifies if swipe detection is enabled.
     *
     * @default true
     */
    isEnabled?: boolean

    /**
     * The minimum velocity (in px/ms) required to trigger a swipe event.
     *
     * @default 0.4
     */
    threshold?: number

    /**
     * Handler invoked when a swipe down gesture is detected.
     */
    onSwipeDown?: () => void

    /**
     * Handler invoked when a swipe left gesture is detected.
     */
    onSwipeLeft?: () => void

    /**
     * Handler invoked when a swipe right gesture is detected.
     */
    onSwipeRight?: () => void

    /**
     * Handler invoked when a swipe up gesture is detected.
     */
    onSwipeUp?: () => void
  } & Omit<HTMLAttributes<HTMLDivElement>, 'onMouseDown' | 'onTouchEnd' | 'onTouchMove' | 'onTouchStart'>
}

// #region Development

if (process.env.NODE_ENV === 'development') {
  SwipeRegion.displayName = 'SwipeRegion'
}

// #endregion
