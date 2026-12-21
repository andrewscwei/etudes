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
   * Specifies whether to handle the click in the capture phase, i.e. before
   * handlers on descendants, instead of the bubble phase.
   *
   * @default false
   */
  capture?: boolean

  /**
   * Specifies which type of click to handle, with `'both'` handling left and
   * right clicks.
   *
   * @default 'left'
   */
  mode?: 'both' | 'left' | 'right'

  /**
   * Specifies whether to leave out clicks on or inside interactive elements,
   * e.g. links, buttons, form controls and elements with an interactive ARIA
   * role. The action is not invoked for these clicks and their native behavior
   * and propagation are left untouched.
   *
   * Elements that only have a click listener, e.g. a `<div>` with `onClick`,
   * are not considered interactive, but clicks that are already default
   * prevented when they reach the hook are also left out. Note that when
   * `target` is `'element'`, React handlers on descendants run after the hook,
   * so calling `event.preventDefault()` in them has no effect on it.
   *
   * @default false
   */
  shouldExcludeInteractiveElements?: boolean

  /**
   * Specifies whether to prevent the native click behavior, e.g. links
   * navigating and forms submitting, or the browser context menu opening when
   * `mode` is `'right'` or `'both'`.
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
    shouldExcludeInteractiveElements = false,
    shouldPreventDefault = true,
    shouldStopPropagation = true,
  } = (typeof actionOrOptions === 'object' ? actionOrOptions : options) ?? {}

  const actionRef = useLatest(action)

  const attach = useCallback((eventTarget: EventTarget) => {
    const eventTypes = {
      both: ['click', 'contextmenu'],
      left: ['click'],
      right: ['contextmenu'],
    }[mode]

    const listener = (event: Event) => {
      if (shouldExcludeInteractiveElements && (event.defaultPrevented || isInteractiveEvent(event))) return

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
  }, [actionRef, capture, mode, shouldExcludeInteractiveElements, shouldPreventDefault, shouldStopPropagation])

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
