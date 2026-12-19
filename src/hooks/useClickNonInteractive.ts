import { useEffect } from 'react'

import { isInteractiveEvent } from '../utils/isInteractiveEvent.js'
import { useLatest } from './useLatest.js'

/**
 * Type describing the options of {@link useClickNonInteractive}.
 */
export type UseClickNonInteractiveOptions = {
  /**
   * Specifies whether the hook is enabled.
   *
   * @default true
   */
  isEnabled?: boolean
}

/**
 * Hook for handling clicks anywhere in the window except on or inside
 * interactive elements, e.g. links, buttons, form controls and elements with an
 * interactive ARIA role.
 *
 * Elements that only have a click listener, e.g. a `<div>` with `onClick`, are
 * not considered interactive, but their listeners can call
 * `event.preventDefault()` to keep the handler from being called.
 *
 * @param handler The handler to call when a non-interactive area is clicked.
 * @param options See {@link UseClickNonInteractiveOptions}.
 */
export function useClickNonInteractive(
  handler: () => void,
  {
    isEnabled = true,
  }: UseClickNonInteractiveOptions = {},
): void {
  const handlerRef = useLatest(handler)

  useEffect(() => {
    if (!isEnabled) return

    const listener = (event: MouseEvent) => {
      if (event.defaultPrevented || isInteractiveEvent(event)) return

      handlerRef.current()
    }

    window.addEventListener('click', listener)

    return () => {
      window.removeEventListener('click', listener)
    }
  }, [handlerRef, isEnabled])
}
