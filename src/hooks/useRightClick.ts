import { type RefCallback, useCallback, useEffect } from 'react'

import { useLatest } from './useLatest.js'

/**
 * Type describing the options of {@link useRightClick}.
 */
export type UseRightClickOptions = {
  /**
   * Specifies whether the hook is enabled.
   *
   * @default true
   */
  isEnabled?: boolean

  /**
   * Specifies whether to handle the right click in the capture phase, i.e.
   * before handlers on descendants, instead of the bubble phase.
   *
   * @default false
   */
  capture?: boolean

  /**
   * Specifies whether to prevent the default browser context menu.
   *
   * @default true
   */
  shouldPreventDefault?: boolean

  /**
   * Specifies whether to stop propagation of the right click event. This has no
   * effect on other handlers when `target` is `'window'` unless `capture` is
   * `true`.
   *
   * @default true
   */
  shouldStopPropagation?: boolean

  /**
   * Specifies where to apply right click handling, either to an element or to
   * the window.
   *
   * @default 'window'
   */
  target?: 'element' | 'window'
}

/**
 * Hook for overriding the browser-default right click context menu action on
 * the window.
 *
 * @param action The function to invoke instead.
 * @param options See {@link UseRightClickOptions}.
 */
export function useRightClick(
  action: () => void,
  options?: { target?: 'window' } & UseRightClickOptions,
): void

/**
 * Hook for overriding the browser-default right click context menu action on an
 * element.
 *
 * @param action The function to invoke instead.
 * @param options See {@link UseRightClickOptions}.
 *
 * @returns A callback ref to attach to the element.
 */
export function useRightClick<T extends HTMLElement = HTMLElement>(
  action: () => void,
  options: { target: 'element' } & UseRightClickOptions,
): RefCallback<T>

export function useRightClick<T extends HTMLElement = HTMLElement>(
  action: () => void,
  {
    capture = false,
    target = 'window',
    isEnabled = true,
    shouldPreventDefault = true,
    shouldStopPropagation = true,
  }: UseRightClickOptions = {},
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

    element.addEventListener('contextmenu', listener, { capture })

    return () => {
      element.removeEventListener('contextmenu', listener, { capture })
    }
  }, [target, shouldPreventDefault, shouldStopPropagation, isEnabled, capture, actionRef])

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

    window.addEventListener('contextmenu', listener, { capture })

    return () => {
      window.removeEventListener('contextmenu', listener, { capture })
    }
  }, [shouldStopPropagation, target, shouldPreventDefault, isEnabled, capture, actionRef])

  if (target === 'element') {
    return elementRef
  }
}
