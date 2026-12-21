import { useSyncExternalStore } from 'react'

import { getSystemColorScheme } from '../utils/getSystemColorScheme.js'

type ColorScheme = 'dark' | 'light'

const MEDIA_QUERY = '(prefers-color-scheme: dark)'

/**
 * Hook for getting the current system color scheme. The color scheme is updated
 * automatically when the system color scheme changes.
 *
 * @param defaultValue The color scheme to use during server rendering and
 *                     hydration, where the system color scheme is unknown,
 *                     defaults to `'light'`.
 *
 * @returns The current system color scheme.
 */
export function useSystemColorScheme(
  defaultValue: ColorScheme = 'light',
): ColorScheme {
  return useSyncExternalStore(subscribe, getSystemColorScheme, () => defaultValue)
}

function subscribe(onChange: () => void) {
  const mediaQuery = window.matchMedia(MEDIA_QUERY)

  mediaQuery.addEventListener('change', onChange)

  return () => {
    mediaQuery.removeEventListener('change', onChange)
  }
}
