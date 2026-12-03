import { useSyncExternalStore } from 'react'

const subscribe = () => () => {}
const getSnapshot = () => true
const getServerSnapshot = () => false

/**
 * Hook indicating whether DOM APIs such as `document` are safe to use during
 * render. Returns `false` on the server and during hydration, `true` otherwise.
 *
 * @returns `true` if rendering on the client outside of hydration.
 */
export function useIsClient(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}
