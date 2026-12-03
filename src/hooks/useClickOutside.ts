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

    const pointerDownListener = (event: PointerEvent) => {
      isFromOutside = !isInside(event.target)
    }

    const clickListener = (event: MouseEvent) => {
      if (!isFromOutside || isInside(event.target)) return

      isFromOutside = false
      handlerRef.current()
    }

    const rightClickListener = (event: MouseEvent) => {
      if (!isFromOutside || isInside(event.target)) return

      event.preventDefault()

      isFromOutside = false
      handlerRef.current()
    }

    window.addEventListener('pointerdown', pointerDownListener, true)
    window.addEventListener('click', clickListener, true)
    window.addEventListener('contextmenu', rightClickListener, true)

    return () => {
      window.removeEventListener('pointerdown', pointerDownListener, true)
      window.removeEventListener('click', clickListener, true)
      window.removeEventListener('contextmenu', rightClickListener, true)
    }
  }, [handlerRef, isEnabled])
}
