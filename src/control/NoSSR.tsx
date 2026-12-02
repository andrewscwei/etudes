import { type PropsWithChildren, type ReactNode, Suspense, useSyncExternalStore } from 'react'

/**
 * Renders its children only on the client. On the server and during hydration,
 * `fallback` is rendered instead.
 */
export function NoSSR({
  children,
  fallback,
}: Readonly<NoSSR.Props>) {
  const isClient = useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot)

  if (!isClient) return fallback

  return (
    <Suspense fallback={fallback}>
      {children}
    </Suspense>
  )
}

export namespace NoSSR {
  /**
   * Type describing the props of {@link NoSSR}.
   */
  export type Props = PropsWithChildren<{
    /**
     * Fallback node to render on the server, during hydration, and while
     * children suspend.
     */
    fallback?: ReactNode
  }>
}

// #region Utilities

function subscribe() {
  return () => {}
}

function getClientSnapshot() {
  return true
}

function getServerSnapshot() {
  return false
}

// #endregion

// #region Development

if (process.env.NODE_ENV === 'development') {
  NoSSR.displayName = 'NoSSR'
}

// #endregion
