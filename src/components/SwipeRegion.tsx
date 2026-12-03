import { type HTMLAttributes, type Ref, useRef } from 'react'
import { Point } from 'spase'

type Gesture = {
  endPosition?: Point.Point
  startPosition: Point.Point
  startTime?: number
}

/**
 * An {@link HTMLDivElement} container that detects swipe gestures.
 */
export function SwipeRegion({
  ref,
  children,
  threshold = 0.5,
  isEnabled = true,
  onSwipeDown,
  onSwipeLeft,
  onSwipeRight,
  onSwipeUp,
  ...props
}: SwipeRegion.Props) {
  const gestureRef = useRef<Gesture>(undefined)

  const onDragStart = (x: number, y: number) => {
    if (isNaN(x) || isNaN(y)) return onDragCancel()

    gestureRef.current = { startPosition: Point.make(x, y) }
  }

  const onDragMove = (x: number, y: number, timestamp: number) => {
    const gesture = gestureRef.current
    if (!gesture) return

    const { startPosition } = gesture
    if (startPosition.x === x && startPosition.y === y) return

    if (gesture.startTime === undefined) gesture.startTime = timestamp
    gesture.endPosition = Point.make(x, y)
  }

  const onDragEnd = (timeStamp: number) => {
    const gesture = gestureRef.current

    onDragCancel()

    if (!isEnabled || !gesture) return

    const { endPosition, startPosition, startTime } = gesture
    if (startTime === undefined || endPosition === undefined) return

    const dt = timeStamp - startTime
    const dx = endPosition.x - startPosition.x
    const dy = endPosition.y - startPosition.y
    const vx = dx / dt
    const vy = dy / dt

    if (Math.abs(vx) >= threshold && Math.abs(vx) > Math.abs(vy)) {
      if (vx > 0) {
        onSwipeRight?.()
      } else {
        onSwipeLeft?.()
      }
    } else if (Math.abs(vy) >= threshold && Math.abs(vy) > Math.abs(vx)) {
      if (vy > 0) {
        onSwipeDown?.()
      } else {
        onSwipeUp?.()
      }
    }
  }

  const onDragCancel = () => {
    gestureRef.current = undefined
  }

  return (
    <div
      {...props}
      ref={ref}
      onMouseDown={event => onDragStart(event.clientX, event.clientY)}
      onMouseLeave={() => onDragCancel()}
      onMouseMove={event => onDragMove(event.clientX, event.clientY, event.timeStamp)}
      onMouseUp={event => onDragEnd(event.timeStamp)}
      onTouchEnd={event => onDragEnd(event.timeStamp)}
      onTouchMove={event => onDragMove(event.targetTouches[0].clientX, event.targetTouches[0].clientY, event.timeStamp)}
      onTouchStart={event => onDragStart(event.targetTouches[0].clientX, event.targetTouches[0].clientY)}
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
     */
    isEnabled?: boolean

    /**
     * The minimum velocity (in pixels per millisecond) required to trigger a
     * swipe event.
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
  } & Omit<HTMLAttributes<HTMLDivElement>, 'onMouseDown' | 'onMouseLeave' | 'onMouseMove' | 'onMouseUp' | 'onTouchEnd' | 'onTouchMove' | 'onTouchStart'>
}

// #region Development

if (process.env.NODE_ENV === 'development') {
  SwipeRegion.displayName = 'SwipeRegion'
}

// #endregion
