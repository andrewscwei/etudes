import { type RefObject, useLayoutEffect, useRef } from 'react'

/**
 * Hook for storing the latest value in a ref.
 *
 * @param value The value to store.
 *
 * @returns A ref object containing the latest value.
 */
export function useLatest<T>(value: T): RefObject<T> {
  const ref = useRef(value)

  useLayoutEffect(() => {
    ref.current = value
  }, [value])

  return ref
}
