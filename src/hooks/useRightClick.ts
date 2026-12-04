import { type RefCallback, useCallback, useEffect } from 'react'

import { useLatest } from './useLatest.js'

/**
 * Type describing the options of {@link useRightClick}.
 */
export type UseRightClickOptions = {
  /**
   * Specifies whether the hook is enabled.
   */
  isEnabled?: boolean

  /**
   * Specifies where to apply right click handling, either to an element or to
   * the window.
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
 * Hook for overriding the browser-default right click context menu action on
 * an element.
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
  { target = 'window', isEnabled = true }: UseRightClickOptions = {},
): RefCallback<T> | void {
  const actionRef = useLatest(action)

  const elementRef = useCallback((element: null | T) => {
    if (!element || !isEnabled || target !== 'element') return

    const listener = (e: MouseEvent) => {
      e.preventDefault()
      e.stopPropagation()
      actionRef.current?.()
    }

    element.addEventListener('contextmenu', listener)

    return () => {
      element.removeEventListener('contextmenu', listener)
    }
  }, [actionRef, isEnabled, target])

  useEffect(() => {
    if (!isEnabled || target !== 'window') return

    const listener = (e: MouseEvent) => {
      e.preventDefault()
      actionRef.current?.()
    }

    window.addEventListener('contextmenu', listener)

    return () => {
      window.removeEventListener('contextmenu', listener)
    }
  }, [actionRef, isEnabled, target])

  if (target === 'element') {
    return elementRef
  }
}
