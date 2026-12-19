import { useEffect } from 'react'

import { isInteractiveEvent } from '../utils/isInteractiveEvent.js'
import { useLatest } from './useLatest.js'

/**
 * Type describing the options of {@link useRightClickNonInteractive}.
 */
export type UseRightClickNonInteractiveOptions = {
  /**
   * Specifies whether the hook is enabled.
   *
   * @default true
   */
  isEnabled?: boolean

  /**
   * Specifies whether to prevent the default browser context menu when the
   * handler is called.
   *
   * @default true
   */
  shouldPreventDefault?: boolean
}

/**
 * Hook for handling right clicks anywhere in the window except on or inside
 * interactive elements, e.g. links, buttons, form controls and elements with an
 * interactive ARIA role.
 *
 * Elements that only have a right click listener, e.g. a `<div>` with
 * `onContextMenu`, are not considered interactive, but their listeners can call
 * `event.preventDefault()` to keep the handler from being called.
 *
 * @param handler The handler to call when a non-interactive area is right
 *                clicked.
 * @param options See {@link UseRightClickNonInteractiveOptions}.
 */
export function useRightClickNonInteractive(
  handler: () => void,
  {
    isEnabled = true,
    shouldPreventDefault = true,
  }: UseRightClickNonInteractiveOptions = {},
): void {
  const handlerRef = useLatest(handler)

  useEffect(() => {
    if (!isEnabled) return

    const listener = (event: MouseEvent) => {
      if (event.defaultPrevented || isInteractiveEvent(event)) return

      if (shouldPreventDefault) {
        event.preventDefault()
      }

      handlerRef.current()
    }

    window.addEventListener('contextmenu', listener)

    return () => {
      window.removeEventListener('contextmenu', listener)
    }
  }, [handlerRef, isEnabled, shouldPreventDefault])
}
