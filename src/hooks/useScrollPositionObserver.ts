import { type RefCallback, useCallback, useEffect } from 'react'
import { Point } from 'spase'

import { useLatest } from './useLatest.js'

export type ScrollPositionInfo = {
  current: Point.Point
  end: Point.Point
  progress: Point.Point
  start: Point.Point
}

type ChangeHandler = (newInfo: ScrollPositionInfo, oldInfo: ScrollPositionInfo | undefined) => void

/**
 * Type describing the options of {@link useScrollPositionObserver}.
 */
export type UseScrollPositionObserverOptions = {
  /**
   * What to track the scroll position of: `'window'` tracks the viewport,
   * `'element'` the element the returned ref is attached to. Defaults to
   * `'window'`.
   */
  target?: 'element' | 'window'
}

/**
 * Hook for tracking the scroll position of the viewport.
 *
 * @param onChange Handler invoked when the scroll position changes.
 * @param options See {@link UseScrollPositionObserverOptions}.
 */
export function useScrollPositionObserver(
  onChange: ChangeHandler,
  options?: { target?: 'window' } & UseScrollPositionObserverOptions,
): void

/**
 * Hook for tracking the scroll position of an element.
 *
 * @param onChange Handler invoked when the scroll position changes.
 * @param options See {@link UseScrollPositionObserverOptions}.
 *
 * @returns A callback ref to attach to the scrollable element.
 */
export function useScrollPositionObserver<T extends HTMLElement = HTMLElement>(
  onChange: ChangeHandler,
  options: { target: 'element' } & UseScrollPositionObserverOptions,
): RefCallback<T>

export function useScrollPositionObserver<T extends HTMLElement = HTMLElement>(
  onChange: ChangeHandler,
  { target = 'window' }: UseScrollPositionObserverOptions = {},
): RefCallback<T> | void {
  const changeHandlerRef = useLatest(onChange)

  const listen = useCallback((scrollTarget: HTMLElement | Window) => {
    let prevInfo: ScrollPositionInfo | undefined
    let frameId: number | undefined

    const handler = () => {
      const newInfo = scrollTarget instanceof HTMLElement ? getElementScrollPositionInfo(scrollTarget) : getViewportScrollPositionInfo()

      changeHandlerRef.current(newInfo, prevInfo)
      prevInfo = newInfo
    }

    const tick = () => {
      if (frameId !== undefined) return
      if (typeof requestAnimationFrame !== 'function') return

      frameId = requestAnimationFrame(() => {
        frameId = undefined
        handler()
      })
    }

    scrollTarget.addEventListener('scroll', tick, { passive: true })
    window.addEventListener('resize', tick)
    window.addEventListener('orientationchange', tick)

    tick()

    return () => {
      if (frameId !== undefined) cancelAnimationFrame(frameId)

      scrollTarget.removeEventListener('scroll', tick)
      window.removeEventListener('resize', tick)
      window.removeEventListener('orientationchange', tick)
    }
  }, [changeHandlerRef])

  useEffect(() => {
    if (target !== 'window') return

    return listen(window)
  }, [listen, target])

  const elementRef = useCallback((element: null | T) => {
    if (!element || target !== 'element') return

    return listen(element)
  }, [listen, target])

  if (target === 'element') return elementRef
}

// #region Utilities

function getViewportScrollPositionInfo(): ScrollPositionInfo {
  const scrollLeft = window.scrollX
  const scrollTop = window.scrollY
  const maxScrollLeft = document.documentElement.scrollWidth - window.innerWidth
  const maxScrollTop = document.documentElement.scrollHeight - window.innerHeight

  return {
    current: Point.make(scrollLeft, scrollTop),
    end: Point.make(maxScrollLeft, maxScrollTop),
    progress: Point.make(maxScrollLeft > 0 ? scrollLeft / maxScrollLeft : 0, maxScrollTop > 0 ? scrollTop / maxScrollTop : 0),
    start: Point.make(0, 0),
  }
}

function getElementScrollPositionInfo(element: HTMLElement): ScrollPositionInfo {
  const scrollLeft = element.scrollLeft
  const scrollTop = element.scrollTop
  const maxScrollLeft = element.scrollWidth - element.clientWidth
  const maxScrollTop = element.scrollHeight - element.clientHeight

  return {
    current: Point.make(scrollLeft, scrollTop),
    end: Point.make(maxScrollLeft, maxScrollTop),
    progress: Point.make(maxScrollLeft > 0 ? scrollLeft / maxScrollLeft : 0, maxScrollTop > 0 ? scrollTop / maxScrollTop : 0),
    start: Point.make(0, 0),
  }
}

// #endregion
