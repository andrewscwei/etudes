import { type RefCallback, useCallback } from 'react'

import { useLatest } from './useLatest.js'

/**
 * Hook for monitoring the change in intersection between an element and the
 * viewport.
 *
 * @param handler Handler invoked when the intersection changes.
 *
 * @returns A stable callback ref to attach to the element.
 */
export function useIntersectionObserver<T extends HTMLElement = HTMLElement>(
  handler: (element: T) => void,
): RefCallback<T> {
  const handlerRef = useLatest(handler)

  return useCallback((element: null | T) => {
    if (!element) return

    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.target === element) {
          handlerRef.current?.(element)
          break
        }
      }
    })

    observer.observe(element)

    return () => {
      observer.disconnect()
    }
  }, [handlerRef])
}
