import { type RefCallback, useCallback } from 'react'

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
   * Specifies which type of click to handle, with `'both'` handling left and
   * right clicks. The browser context menu is prevented from opening for right
   * clicks that are handled.
   *
   * @default 'left'
   */
  mode?: 'both' | 'left' | 'right'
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
    mode = 'left',
    isEnabled = true,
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

      if (event.type === 'contextmenu') {
        event.preventDefault()
      }

      isFromOutside = false
      handlerRef.current(event)
    }

    window.addEventListener('pointerdown', pointerDownHandler, true)
    eventTypes.forEach(eventType => window.addEventListener(eventType, clickHandler, true))

    return () => {
      window.removeEventListener('pointerdown', pointerDownHandler, true)
      eventTypes.forEach(eventType => window.removeEventListener(eventType, clickHandler, true))
    }
  }, [handlerRef, isEnabled, mode])
}
