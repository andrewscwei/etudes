import { createContext, type PropsWithChildren, use, useState } from 'react'
import { Point } from 'spase'

import { useScrollPositionObserver } from '../hooks/useScrollPositionObserver.js'

type Props = PropsWithChildren<{
  /**
   * Distance (in pixels) from the bottom of the scrollable area within which
   * the scroll position is considered to be at the bottom.
   *
   * @default 0
   */
  scrollBottomOffset?: number

  /**
   * Distance (in pixels) from the top of the scrollable area within which the
   * scroll position is considered to be at the top.
   *
   * @default 0
   */
  scrollTopOffset?: number
}>

/**
 * Provides the scroll position of the viewport to its descendants.
 */
export function ScrollPositionProvider({
  children,
  scrollBottomOffset = 0,
  scrollTopOffset = 0,
}: Props) {
  const [isScrollTop, setIsScrollTop] = useState(true)
  const [isScrollBottom, setIsScrollBottom] = useState(false)
  const [info, setInfo] = useState(INITIAL_CONTEXT_VALUE)

  useScrollPositionObserver(newInfo => {
    setInfo(newInfo)
    setIsScrollTop(newInfo.current.y <= (newInfo.start.y + scrollTopOffset))
    setIsScrollBottom(newInfo.current.y >= (newInfo.end.y - scrollBottomOffset))
  })

  return (
    <ScrollTopContext.Provider value={isScrollTop}>
      <ScrollBottomContext.Provider value={isScrollBottom}>
        <ScrollPositionContext.Provider value={info}>
          {children}
        </ScrollPositionContext.Provider>
      </ScrollBottomContext.Provider>
    </ScrollTopContext.Provider>
  )
}

// #region Contexts

type ContextValue = {
  current: Point.Point
  end: Point.Point
  progress: Point.Point
  start: Point.Point
}

const INITIAL_CONTEXT_VALUE: ContextValue = {
  current: Point.zero,
  end: Point.zero,
  progress: Point.zero,
  start: Point.zero,
}

/**
 * Provides information about the current scroll position of a scrollable area.
 */
const ScrollPositionContext = createContext(INITIAL_CONTEXT_VALUE)

/**
 * Indicates whether the scroll position is at the top of the scrollable area.
 */
const ScrollTopContext = createContext(true)

/**
 * Indicates whether the scroll position is at the bottom of the scrollable
 * area.
 */
const ScrollBottomContext = createContext(false)

// #endregion

// #region Hooks

/**
 * Hook to determine if the scroll position is at the top of the scrollable
 * area.
 *
 * @returns `true` if the scroll position is at the top, `false` otherwise.
 */
export function useIsScrollTop() {
  const context = use(ScrollTopContext)
  if (context === undefined) {
    console.warn('[etudes::useIsScrollTop] `useIsScrollTop` must be used within a `ScrollPositionProvider`')
  }

  return context ?? true
}

/**
 * Hook to determine if the scroll position is at the bottom of the scrollable
 * area.
 *
 * @returns `true` if the scroll position is at the bottom, `false` otherwise.
 */
export function useIsScrollBottom() {
  const context = use(ScrollBottomContext)
  if (context === undefined) {
    console.warn('[etudes::useIsScrollBottom] `useIsScrollBottom` must be used within a `ScrollPositionProvider`')
  }

  return context ?? false
}

/**
 * Hook to access the current scroll position information from the nearest
 * `ScrollPositionProvider` in the component tree.
 *
 * @returns The current scroll position information, including the current
 *          scroll position. If the hook is used outside of a
 *          `ScrollPositionProvider`, it will return zero values.
 */
export function useScrollPosition() {
  const context = use(ScrollPositionContext)
  if (!context) {
    console.warn('[etudes::useScrollPosition] `useScrollPosition` must be used within a `ScrollPositionProvider`')
  }

  return context ?? {
    current: Point.zero,
    end: Point.zero,
    progress: Point.zero,
    start: Point.zero,
  }
}

// #endregion

// #region Development

if (process.env.NODE_ENV === 'development') {
  ScrollPositionProvider.displayName = 'ScrollPositionProvider'
  ScrollPositionContext.displayName = 'ScrollPositionContext'
  ScrollTopContext.displayName = 'ScrollTopContext'
  ScrollBottomContext.displayName = 'ScrollBottomContext'
}

// #endregion
