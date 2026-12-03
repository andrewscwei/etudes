import { useState } from 'react'

/**
 * Returns the value that `value` had before it last changed. Re-renders that do
 * not change `value` keep returning the same previous value.
 *
 * @param value The current value.
 * @param initialValue The initial value to return on the first render. If not
 *                     provided, the hook will return `undefined` on the first
 *                     render.
 *
 * @returns The previous value.
 */
export function usePrevious<T>(
  value: T,
  initialValue: T,
): T

/**
 * Returns the value that `value` had before it last changed. Re-renders that do
 * not change `value` keep returning the same previous value.
 *
 * @param value The current value.
 *
 * @returns The previous value, or `undefined` if there is no previous value.
 */
export function usePrevious<T>(
  value: T,
): T | undefined

export function usePrevious<T>(
  value: T,
  initialValue?: T,
): T | undefined {
  const [current, setCurrent] = useState(value)
  const [previous, setPrevious] = useState(initialValue)

  if (!Object.is(value, current)) {
    setPrevious(current)
    setCurrent(value)
  }

  return previous
}
