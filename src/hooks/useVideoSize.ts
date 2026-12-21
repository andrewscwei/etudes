import { useCallback, useState } from 'react'
import { Size } from 'spase'

import { useLatest } from './useLatest.js'
import { useVideoMetadataLoader, type UseVideoMetadataLoaderOptions } from './useVideoMetadataLoader.js'

/**
 * Type describing the options of {@link useVideoSize}.
 */
type UseVideoSizeOptions = {
  /**
   * If `false`, the size will be reset to `undefined` when the video begins
   * loading or when an error occurs.
   *
   * @default true
   */
  preservesSizeBetweenLoads?: boolean
} & UseVideoMetadataLoaderOptions

/**
 * Hook for retrieving the size of a video.
 *
 * @param params See {@link UseVideoSizeParams}.
 * @param options See {@link UseVideoSizeOptions}.
 *
 * @returns The actual size of the video if loading was successful, `undefined`
 *          otherwise.
 */
export function useVideoSize(
  src?: string,
  {
    preservesSizeBetweenLoads = true,
    onError,
    onLoad,
    onLoadStart,
  }: UseVideoSizeOptions = {},
): Size.Size | undefined {
  const [size, setSize] = useState<Size.Size>()

  const onLoadStartRef = useLatest(onLoadStart)
  const onLoadRef = useLatest(onLoad)
  const onErrorRef = useLatest(onError)

  const handleLoadStart = useCallback((element: HTMLVideoElement) => {
    if (!preservesSizeBetweenLoads) setSize(undefined)

    onLoadStartRef.current?.(element)
  }, [onLoadStartRef, preservesSizeBetweenLoads])

  const handleLoadComplete = useCallback((element: HTMLVideoElement) => {
    setSize(getSize(element))

    onLoadRef.current?.(element)
  }, [onLoadRef])

  const handleLoadError = useCallback((element: HTMLVideoElement) => {
    if (!preservesSizeBetweenLoads) setSize(undefined)

    onErrorRef.current?.(element)
  }, [onErrorRef, preservesSizeBetweenLoads])

  useVideoMetadataLoader(src, {
    onError: handleLoadError,
    onLoad: handleLoadComplete,
    onLoadStart: handleLoadStart,
  })

  return size
}

// #region Utilities

function getSize(element?: HTMLVideoElement): Size.Size | undefined {
  if (!element) return undefined
  if (typeof element.videoWidth !== 'number') return undefined
  if (typeof element.videoHeight !== 'number') return undefined

  return Size.make(element.videoWidth, element.videoHeight)
}

// #endregion
