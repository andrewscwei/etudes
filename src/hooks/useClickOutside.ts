import { type RefCallback, useCallback } from 'react'

import { isInteractiveEvent } from '../utils/isInteractiveEvent.js'
import { useLatest } from './useLatest.js'

/**
 * Type describing the options of {@link useClickOutside}.
 */
export type UseClickOutsideOptions = {
  /**
   * Specifies whether the hook is enabled.
   *
   * @default true
   */
  isEnabled?: boolean

  /**
   * Specifies whether to handle clicks in the capture phase.
   *
   * @default true
   */
  capture?: boolean

  /**
   * Specifies which type of click to handle.
   *
   * @default 'left'
   */
  mode?: 'both' | 'left' | 'right'

  /**
   * Specifies whether to prevent the native click behavior, including the
   * context menu for right clicks.
   *
   * @default true
   */
  shouldPreventDefault?: boolean

  /**
   * Specifies whether to stop propagation of the click event.
   *
   * @default true
   */
  shouldStopPropagation?: boolean

  /**
   * Specifies whether to abort when the click lands on an interactive element,
   * e.g. a link or button, or is already default prevented.
   *
   * @default false
   */
  shouldYieldToInteractive?: boolean
}

/**
 * Hook for adding click outside interaction to an element. Click outside is
 * detected when a pointer down event starts outside the element. This allows
 * users to drag from inside the element to outside of it without triggering
 * the click outside handler.
 *
 * @param handler The handler to call when a click outside the element is
 *                detected.
 * @param options See {@link UseClickOutsideOptions}.
 *
 * @returns A callback ref to attach to the element.
 */
export function useClickOutside<T extends HTMLElement = HTMLElement>(
  handler: (event: MouseEvent) => void,
  {
    capture = true,
    mode = 'left',
    isEnabled = true,
    shouldPreventDefault = true,
    shouldStopPropagation = true,
    shouldYieldToInteractive = false,
  }: UseClickOutsideOptions = {},
): RefCallback<T> {
  const handlerRef = useLatest(handler)

  return useCallback((element: null | T) => {
    if (!element || !isEnabled) return

    const eventTypes = {
      both: ['click', 'contextmenu'] as const,
      left: ['click'] as const,
      right: ['contextmenu'] as const,
    }[mode]

    let isFromOutside = false

    const isInside = (node: EventTarget | null) => node instanceof Node && element.contains(node)

    const pointerDownHandler = (event: PointerEvent) => {
      isFromOutside = !isInside(event.target)
    }

    const clickHandler = (event: MouseEvent) => {
      if (!isFromOutside || isInside(event.target)) return

      isFromOutside = false

      if (shouldYieldToInteractive && (event.defaultPrevented || isInteractiveEvent(event))) return

      if (shouldPreventDefault) {
        event.preventDefault()
      }

      if (shouldStopPropagation) {
        event.stopPropagation()
      }

      handlerRef.current(event)
    }

    window.addEventListener('pointerdown', pointerDownHandler, true)
    eventTypes.forEach(eventType => window.addEventListener(eventType, clickHandler, { capture }))

    return () => {
      window.removeEventListener('pointerdown', pointerDownHandler, true)
      eventTypes.forEach(eventType => window.removeEventListener(eventType, clickHandler, { capture }))
    }
  }, [handlerRef, capture, isEnabled, mode, shouldPreventDefault, shouldStopPropagation, shouldYieldToInteractive])
}
