import { type RefCallback, useCallback } from 'react'

import { useLatest } from './useLatest.js'

/**
 * Type describing the options of {@link useClickOutside}.
 */
export type UseClickOutsideOptions = {
  /**
   * Specifies whether the hook is enabled.
   */
  isEnabled?: boolean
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
  handler: () => void,
  {
    isEnabled = true,
  }: UseClickOutsideOptions = {},
): RefCallback<T> {
  const handlerRef = useLatest(handler)

  return useCallback((element: null | T) => {
    if (!element || !isEnabled) return

    let isFromOutside = false

    const isInside = (node: EventTarget | null) => node instanceof Node && element.contains(node)

    const pointerDownHandler = (event: PointerEvent) => {
      isFromOutside = !isInside(event.target)
    }

    const clickHandler = (event: MouseEvent) => {
      if (!isFromOutside || isInside(event.target)) return

      isFromOutside = false
      handlerRef.current()
    }

    const rightClickHandler = (event: MouseEvent) => {
      if (!isFromOutside || isInside(event.target)) return

      event.preventDefault()

      isFromOutside = false
      handlerRef.current()
    }

    window.addEventListener('pointerdown', pointerDownHandler, true)
    window.addEventListener('click', clickHandler, true)
    window.addEventListener('contextmenu', rightClickHandler, true)

    return () => {
      window.removeEventListener('pointerdown', pointerDownHandler, true)
      window.removeEventListener('click', clickHandler, true)
      window.removeEventListener('contextmenu', rightClickHandler, true)
    }
  }, [handlerRef, isEnabled])
}
