import { type RefCallback, useCallback, useEffect } from 'react'

import { useLatest } from './useLatest.js'

/**
 * Type describing the options of {@link useClick}.
 */
export type UseClickOptions = {
  /**
   * Specifies whether the hook is enabled.
   *
   * @default true
   */
  isEnabled?: boolean

  /**
   * Specifies whether to handle the click in the capture phase, i.e. before
   * handlers on descendants, instead of the bubble phase.
   *
   * @default false
   */
  capture?: boolean

  /**
   * Specifies whether to prevent the native click behavior, e.g. links
   * navigating and forms submitting.
   *
   * @default true
   */
  shouldPreventDefault?: boolean

  /**
   * Specifies whether to stop propagation of the click event. This has no
   * effect on other handlers when `target` is `'window'` unless `capture` is
   * `true`.
   *
   * @default true
   */
  shouldStopPropagation?: boolean

  /**
   * Specifies where to apply click handling, either to an element or to the
   * window.
   *
   * @default 'window'
   */
  target?: 'element' | 'window'
}

/**
 * Hook for overriding the browser-default click action on the window.
 *
 * @param action The function to invoke instead.
 * @param options See {@link UseClickOptions}.
 */
export function useClick(
  action: () => void,
  options?: { target?: 'window' } & UseClickOptions,
): void

/**
 * Hook for overriding the browser-default click action on an element.
 *
 * @param action The function to invoke instead.
 * @param options See {@link UseClickOptions}.
 *
 * @returns A callback ref to attach to the element.
 */
export function useClick<T extends HTMLElement = HTMLElement>(
  action: () => void,
  options: { target: 'element' } & UseClickOptions,
): RefCallback<T>

export function useClick<T extends HTMLElement = HTMLElement>(
  action: () => void,
  {
    capture = false,
    target = 'window',
    isEnabled = true,
    shouldPreventDefault = true,
    shouldStopPropagation = true,
  }: UseClickOptions = {},
): RefCallback<T> | void {
  const actionRef = useLatest(action)

  const elementRef = useCallback((element: null | T) => {
    if (!element || !isEnabled || target !== 'element') return

    const listener = (e: MouseEvent) => {
      if (shouldPreventDefault) {
        e.preventDefault()
      }

      if (shouldStopPropagation) {
        e.stopPropagation()
      }

      actionRef.current?.()
    }

    element.addEventListener('click', listener, { capture })

    return () => {
      element.removeEventListener('click', listener, { capture })
    }
  }, [actionRef, capture, isEnabled, shouldPreventDefault, shouldStopPropagation, target])

  useEffect(() => {
    if (!isEnabled || target !== 'window') return

    const listener = (e: MouseEvent) => {
      if (shouldPreventDefault) {
        e.preventDefault()
      }

      if (shouldStopPropagation) {
        e.stopPropagation()
      }

      actionRef.current?.()
    }

    window.addEventListener('click', listener, { capture })

    return () => {
      window.removeEventListener('click', listener, { capture })
    }
  }, [actionRef, capture, isEnabled, shouldPreventDefault, shouldStopPropagation, target])

  if (target === 'element') {
    return elementRef
  }
}
