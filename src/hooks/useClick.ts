import { type RefCallback, useCallback, useEffect } from 'react'

import { isInteractiveEvent } from '../utils/isInteractiveEvent.js'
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
   * Specifies whether to handle clicks in the capture phase.
   *
   * @default false
   */
  capture?: boolean

  /**
   * Specifies which type of click to handle.
   *
   * @default 'left'
   */
  mode?: 'both' | 'left' | 'right'

  /**
   * Specifies whether to prevent the native click behavior, including the
   * context menu for right clicks.
   *
   * @default true
   */
  shouldPreventDefault?: boolean

  /**
   * Specifies whether to stop propagation of the click event.
   *
   * @default true
   */
  shouldStopPropagation?: boolean

  /**
   * Specifies whether to abort when the click lands on an interactive element,
   * e.g. a link or button, or is already default prevented.
   *
   * @default false
   */
  shouldYieldToInteractive?: boolean

  /**
   * Specifies whether to handle clicks on an element or the window.
   *
   * @default 'window'
   */
  target?: 'element' | 'window'
}

/**
 * Hook for overriding the browser-default left or right click action on the
 * window.
 *
 * @param action The function to invoke instead. If not provided, clicks are
 *               absorbed without doing anything.
 * @param options See {@link UseClickOptions}.
 */
export function useClick(
  action?: (event: MouseEvent) => void,
  options?: { target?: 'window' } & UseClickOptions,
): void

/**
 * Hook for overriding the browser-default left or right click action on an
 * element.
 *
 * @param action The function to invoke instead. If not provided, clicks are
 *               absorbed without doing anything.
 * @param options See {@link UseClickOptions}.
 *
 * @returns A callback ref to attach to the element.
 */
export function useClick<T extends HTMLElement = HTMLElement>(
  action: ((event: MouseEvent) => void) | undefined,
  options: { target: 'element' } & UseClickOptions,
): RefCallback<T>

/**
 * Hook for absorbing left or right clicks on the window without doing anything.
 *
 * @param options See {@link UseClickOptions}.
 */
export function useClick(
  options: { target?: 'window' } & UseClickOptions,
): void

/**
 * Hook for absorbing left or right clicks on an element without doing anything.
 *
 * @param options See {@link UseClickOptions}.
 *
 * @returns A callback ref to attach to the element.
 */
export function useClick<T extends HTMLElement = HTMLElement>(
  options: { target: 'element' } & UseClickOptions,
): RefCallback<T>

export function useClick<T extends HTMLElement = HTMLElement>(
  actionOrOptions?: ((event: MouseEvent) => void) | UseClickOptions,
  options?: UseClickOptions,
): RefCallback<T> | void {
  const action = typeof actionOrOptions === 'function' ? actionOrOptions : undefined

  const {
    capture = false,
    mode = 'left',
    target = 'window',
    isEnabled = true,
    shouldPreventDefault = true,
    shouldStopPropagation = true,
    shouldYieldToInteractive = false,
  } = (typeof actionOrOptions === 'object' ? actionOrOptions : options) ?? {}

  const actionRef = useLatest(action)

  const attach = useCallback((eventTarget: EventTarget) => {
    const eventTypes = {
      both: ['click', 'contextmenu'],
      left: ['click'],
      right: ['contextmenu'],
    }[mode]

    const listener = (event: Event) => {
      if (shouldYieldToInteractive && (event.defaultPrevented || isInteractiveEvent(event))) return

      if (shouldPreventDefault) {
        event.preventDefault()
      }

      if (shouldStopPropagation) {
        event.stopPropagation()
      }

      actionRef.current?.(event as MouseEvent)
    }

    eventTypes.forEach(eventType => eventTarget.addEventListener(eventType, listener, { capture }))

    return () => {
      eventTypes.forEach(eventType => eventTarget.removeEventListener(eventType, listener, { capture }))
    }
  }, [actionRef, capture, mode, shouldPreventDefault, shouldStopPropagation, shouldYieldToInteractive])

  const elementRef = useCallback((element: null | T) => {
    if (!element || !isEnabled || target !== 'element') return

    return attach(element)
  }, [attach, isEnabled, target])

  useEffect(() => {
    if (!isEnabled || target !== 'window') return

    return attach(window)
  }, [attach, isEnabled, target])

  if (target === 'element') {
    return elementRef
  }
}
