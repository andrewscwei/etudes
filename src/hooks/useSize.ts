import { type RefCallback, useState } from 'react'
import { Rect, Size } from 'spase'

import { useSizeObserver } from './useSizeObserver.js'

/**
 * Type describing the output of {@link useSize}.
 */
export type UseSizeOutput<T extends HTMLElement = HTMLElement> = {
  /**
   * Stable callback ref to attach to the element.
   */
  ref: RefCallback<T>

  /**
   * The most current size of the element.
   */
  size: Size.Size
}

/**
 * Hook for monitoring changes in and returning the size of an element.
 *
 * @returns See {@link UseSizeOutput}.
 */
export function useSize<T extends HTMLElement = HTMLElement>(): UseSizeOutput<T> {
  const [size, setSize] = useState<Size.Size>(Size.zero)

  const setSizeObserverRef = useSizeObserver<T>(el => {
    const newSize = Rect.size(Rect.from(el))

    setSize(prev => Size.isEqual(prev, newSize) ? prev : newSize)
  })

  return { ref: setSizeObserverRef, size }
}
