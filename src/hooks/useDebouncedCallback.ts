import debounce, { type DebouncedFunction } from 'debounce'
import { useCallback, useLayoutEffect, useRef } from 'react'

type Options = {
  /**
   * Specifies whether a call still waiting on the delay is run on unmount, or
   * when the delay changes, instead of being dropped.
   *
   * @default false
   */
  shouldFlushOnUnmount?: boolean
}

/**
 * Hook for a debounced version of a callback, which runs only once calls have
 * stopped for `delay` milliseconds, with the arguments of the last call.
 *
 * @param callback The function to debounce.
 * @param delay The number of milliseconds to wait after the last call.
 * @param options See {@link Options}.
 *
 * @returns The debounced function.
 */
export function useDebouncedCallback<T extends unknown[]>(
  callback: (...args: T) => void,
  delay: number,
  {
    shouldFlushOnUnmount = false,
  }: Options = {},
) {
  const callbackRef = useRef(callback)
  const debouncedRef = useRef<DebouncedFunction<(...args: T) => void>>(undefined)

  useLayoutEffect(() => {
    callbackRef.current = callback
  })

  useLayoutEffect(() => {
    const debounced = debounce((...args: T) => callbackRef.current(...args), delay)
    debouncedRef.current = debounced

    return () => {
      if (shouldFlushOnUnmount) {
        debounced.flush()
      } else {
        debounced.clear()
      }

      debouncedRef.current = undefined
    }
  }, [delay, shouldFlushOnUnmount])

  return useCallback((...args: T) => {
    debouncedRef.current?.(...args)
  }, [])
}
