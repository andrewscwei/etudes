import { type RefCallback, useCallback } from 'react'
import { Point } from 'spase'

import { useLatest } from './useLatest.js'

/**
 * Distance (in pixels) the pointer must move before dragging starts.
 */
const MOVE_TOLERANCE_PX = 1

/**
 * Type describing the options of {@link useDrag}.
 */
export type UseDragOptions = {
  /**
   * Specifies whether this effect is enabled.
   *
   * @default true
   */
  isEnabled?: boolean

  /**
   * Supported pointer types. Exclude `touch` (and `pen`) to leave those to
   * native scrolling.
   *
   * @default ['mouse', 'pen', 'touch']
   */
  pointerTypes?: ('mouse' | 'pen' | 'touch')[]

  /**
   * Specifies whether the cursor icon should update.
   *
   * @default true
   */
  shouldUpdateCursor?: boolean

  /**
   * Handler invoked when dragging starts.
   *
   * @param startPosition The position (in pixels) where the drag started.
   */
  onDragStart?: (startPosition: Point.Point) => void

  /**
   * Handler invoked when dragging.
   *
   * @param displacement The displacement (in pixels) since the last emitted
   *                     drag move event.
   * @param currentPosition The position (in pixels) where the drag is currently
   *                        at.
   * @param startPosition The position (in pixels) where the drag started.
   */
  onDragMove?: (displacement: Point.Point, currentPosition: Point.Point, startPosition: Point.Point) => void

  /**
   * Handler invoked when dragging ends.
   *
   * @param displacement The displacement (in pixels) since the last emitted
   *                     drag move event.
   * @param endPosition The position (in pixels) where the drag ended.
   * @param startPosition The position (in pixels) where the drag started.
   */
  onDragEnd?: (displacement: Point.Point, endPosition: Point.Point, startPosition: Point.Point) => void
}

/**
 * Hook for adding dragging interaction to an element.
 *
 * While touch or pen input is handled, `touch-action` is set to `none` on the
 * element so the browser does not scroll instead.
 *
 * @param options Additional options.
 *
 * @returns A callback ref to attach to the draggable element.
 */
export function useDrag<T extends HTMLElement = HTMLElement>({
  pointerTypes,
  isEnabled = true,
  shouldUpdateCursor = true,
  onDragEnd,
  onDragMove,
  onDragStart,
}: UseDragOptions = {}): RefCallback<T> {
  const pointerTypesRef = useLatest(pointerTypes)
  const onDragStartRef = useLatest(onDragStart)
  const onDragMoveRef = useLatest(onDragMove)
  const onDragEndRef = useLatest(onDragEnd)

  const handlesTouch = !pointerTypes || pointerTypes.includes('touch') || pointerTypes.includes('pen')

  return useCallback((element: null | T) => {
    if (!element || !isEnabled) return

    let pointerId: number | undefined
    let isDragging = false
    let startPosition = Point.zero
    let dragPosition = Point.zero

    const defaultCursor = element.style.cursor
    const defaultTouchAction = element.style.touchAction

    if (shouldUpdateCursor) element.style.cursor = 'grab'

    // Touch and pen gestures pan the page by default, which cancels the pointer
    // mid-drag. Disable that while those pointer types are handled.
    if (handlesTouch) element.style.touchAction = 'none'

    const pointerDownHandler = (event: PointerEvent) => {
      if (pointerId !== undefined) return
      if (event.pointerType === 'mouse' && event.button !== 0) return

      const types = pointerTypesRef.current
      if (types && !types.includes(event.pointerType as any)) return

      pointerId = event.pointerId
      startPosition = Point.make(event.clientX, event.clientY)
      dragPosition = startPosition

      window.addEventListener('pointermove', pointerMoveHandler)
      window.addEventListener('pointerup', pointerUpHandler)
      window.addEventListener('pointercancel', pointerUpHandler)
    }

    const removeWindowListeners = () => {
      window.removeEventListener('pointermove', pointerMoveHandler)
      window.removeEventListener('pointerup', pointerUpHandler)
      window.removeEventListener('pointercancel', pointerUpHandler)
    }

    const pointerMoveHandler = (event: PointerEvent) => {
      if (event.pointerId !== pointerId) return

      const position = Point.make(event.clientX, event.clientY)

      if (!isDragging) {
        if (Math.hypot(position.x - startPosition.x, position.y - startPosition.y) <= MOVE_TOLERANCE_PX) return

        isDragging = true

        element.setPointerCapture(event.pointerId)
        window.getSelection()?.removeAllRanges()

        if (shouldUpdateCursor) element.style.cursor = 'grabbing'

        onDragStartRef.current?.(startPosition)
      }

      const displacement = Point.subtract(position, dragPosition)

      dragPosition = position

      onDragMoveRef.current?.(displacement, position, startPosition)
    }

    const pointerUpHandler = (event: PointerEvent) => {
      if (event.pointerId !== pointerId) return

      pointerId = undefined

      removeWindowListeners()

      if (element.hasPointerCapture(event.pointerId)) element.releasePointerCapture(event.pointerId)
      if (!isDragging) return

      isDragging = false

      if (shouldUpdateCursor) element.style.cursor = 'grab'

      const position = Point.make(event.clientX, event.clientY)
      const displacement = Point.subtract(position, dragPosition)

      onDragEndRef.current?.(displacement, position, startPosition)
    }

    const preventDefaultHandler = (event: Event) => {
      if (pointerId === undefined) return

      event.preventDefault()
    }

    element.addEventListener('pointerdown', pointerDownHandler)
    element.addEventListener('dragstart', preventDefaultHandler)
    element.addEventListener('selectstart', preventDefaultHandler)

    return () => {
      element.removeEventListener('pointerdown', pointerDownHandler)
      element.removeEventListener('dragstart', preventDefaultHandler)
      element.removeEventListener('selectstart', preventDefaultHandler)

      removeWindowListeners()

      if (pointerId !== undefined && element.hasPointerCapture(pointerId)) {
        element.releasePointerCapture(pointerId)
      }

      element.style.cursor = defaultCursor
      element.style.touchAction = defaultTouchAction

      if (isDragging) {
        onDragEndRef.current?.(Point.zero, dragPosition, startPosition)
      }
    }
  }, [handlesTouch, isEnabled, onDragEndRef, onDragMoveRef, onDragStartRef, pointerTypesRef, shouldUpdateCursor])
}
