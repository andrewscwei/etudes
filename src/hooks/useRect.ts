import { type RefCallback, useCallback, useState } from 'react'
import { Rect } from 'spase'

import { useIntersectionObserver } from './useIntersectionObserver.js'
import { useMergedRef } from './useMergedRef.js'
import { useSizeObserver } from './useSizeObserver.js'

/**
 * Type describing the output of {@link useRect}.
 */
export type UseRectOutput<T extends HTMLElement = HTMLElement> = {
  /**
   * Stable callback ref to attach to the element.
   */
  ref: RefCallback<T>

  /**
   * The most current rect of the element.
   */
  rect: Rect.Rect
}

/**
 * Hook for monitoring changes in and returning the size and position of an
 * element. The rect is measured when the element is attached, and again when
 * it resizes, when its intersection with the viewport changes and when the
 * viewport resizes.
 *
 * @returns See {@link UseRectOutput}.
 */
export function useRect<T extends HTMLElement = HTMLElement>(): UseRectOutput<T> {
  const [rect, setRect] = useState<Rect.Rect>(Rect.zero)

  const measure = useCallback((element: T) => {
    const newRect = Rect.from(element)

    setRect(prev => Rect.isEqual(prev, newRect) ? prev : newRect)
  }, [])

  const setSizeObserverRef = useSizeObserver<T>(measure)
  const setIntersectionObserverRef = useIntersectionObserver<T>(measure)

  const setViewportResizeRef = useCallback((element: null | T) => {
    if (!element) return

    const listener = () => measure(element)

    listener()
    window.addEventListener('resize', listener)

    return () => {
      window.removeEventListener('resize', listener)
    }
  }, [measure])

  const ref = useMergedRef(setSizeObserverRef, setIntersectionObserverRef, setViewportResizeRef)

  return { ref, rect }
}
