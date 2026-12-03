import { type RefCallback, useCallback } from 'react'

import { useLatest } from './useLatest.js'

/**
 * Hook for monitoring the resizing of an element.
 *
 * @param handler Handler invoked when the element resizes, including once when
 *                it starts being observed.
 *
 * @returns A stable callback ref to attach to the element.
 */
export function useSizeObserver<T extends HTMLElement = HTMLElement>(
  handler: (element: T) => void,
): RefCallback<T> {
  const handlerRef = useLatest(handler)

  return useCallback((element: null | T) => {
    if (!element) return

    const observer = new ResizeObserver(() => {
      handlerRef.current?.(element)
    })

    observer.observe(element)

    return () => {
      observer.disconnect()
    }
  }, [handlerRef])
}
