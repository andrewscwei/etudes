import { type ReactEventHandler, type Ref, useEffect, useRef, type VideoHTMLAttributes } from 'react'
import { Size } from 'spase'

import { useLatest } from '../hooks/useLatest.js'
import { useMergedRef } from '../hooks/useMergedRef.js'
import { useVideoMetadataLoader } from '../hooks/useVideoMetadataLoader.js'

/**
 * A component for displaying video content.
 *
 * Note that this component will handle HLS streams automatically, but only if
 * the browser supports it. If the browser does not support HLS streams, then
 * you must include `hls.js` in your project and ensure that it is loaded before
 * this component is rendered, i.e. by including it in the `<head>` of your
 * HTML document.
 *
 * @see {@link https://www.npmjs.com/package/hls.js}
 */
export function Video({
  ref,
  autoLoop = true,
  autoPlay = true,
  playsInline = true,
  poster,
  source,
  hasControls = false,
  isMuted = true,
  onCanPlay,
  onEnd,
  onFullscreenChange,
  onLoadMetadata,
  onLoadMetadataComplete,
  onLoadMetadataError,
  onPause,
  onPlay,
  onSizeChange,
  onTimeUpdate,
  ...props
}: Video.Props) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const setVideoRef = useMergedRef(ref, videoRef)
  const onFullscreenChangeRef = useLatest(onFullscreenChange)

  const handleCanPlay: ReactEventHandler<HTMLVideoElement> = event => {
    const el = event.currentTarget

    if (autoPlay && el.paused) {
      el.play()
    }

    onCanPlay?.()
  }

  const handlePlay: ReactEventHandler<HTMLVideoElement> = _ => {
    onPlay?.()
  }

  const handlePause: ReactEventHandler<HTMLVideoElement> = _ => {
    onPause?.()
  }

  const handleEnd: ReactEventHandler<HTMLVideoElement> = _ => {
    onEnd?.()
  }

  const handleTimeUpdate: ReactEventHandler<HTMLVideoElement> = event => {
    const el = event.currentTarget

    onTimeUpdate?.(el.currentTime, el.duration)
  }

  useVideoMetadataLoader(source, {
    onError: onLoadMetadataError,
    onLoad: element => {
      onLoadMetadataComplete?.()
      onSizeChange?.(Size.make(element.videoWidth, element.videoHeight))
    },
    onLoadStart: onLoadMetadata,
  })

  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    let hls: any

    if (source?.toLowerCase().endsWith('.m3u8')) {
      const canMaybePlay = !!video.canPlayType('application/x-mpegURL')
      const Hls = typeof (window as any).Hls !== 'undefined' ? (window as any).Hls : undefined

      if (!canMaybePlay && Hls?.isSupported()) {
        hls = new Hls()
        hls.loadSource(source)
        hls.attachMedia(video)
      }
    }

    const listener = (_: Event) => {
      const isFullscreen: boolean | undefined = (window.document as any).fullScreen || (window.document as any).mozFullScreen || (window.document as any).webkitIsFullScreen
      if (isFullscreen === undefined) return

      onFullscreenChangeRef.current?.(isFullscreen)
    }

    video.addEventListener('webkitfullscreenchange', listener)
    video.addEventListener('mozfullscreenchange', listener)
    video.addEventListener('fullscreenchange', listener)

    return () => {
      video.pause()
      hls?.destroy()

      video.removeEventListener('webkitfullscreenchange', listener)
      video.removeEventListener('mozfullscreenchange', listener)
      video.removeEventListener('fullscreenchange', listener)
    }
  }, [onFullscreenChangeRef, source])

  useEffect(() => {
    if (!videoRef.current) return
    videoRef.current.muted = isMuted
  }, [isMuted])

  return (
    <video
      {...props}
      ref={setVideoRef}
      autoPlay={autoPlay}
      controls={hasControls}
      loop={autoLoop}
      muted={isMuted}
      playsInline={playsInline}
      poster={poster}
      onCanPlay={handleCanPlay}
      onEnded={handleEnd}
      onPause={handlePause}
      onPlay={handlePlay}
      onTimeUpdate={handleTimeUpdate}
    >
      <source src={source}/>
    </video>
  )
}

export namespace Video {
  /**
   * Type describing the props of {@link Video}.
   */
  export type Props = {
    /**
     * Specifies if the video should loop.
     *
     * @default true
     */
    autoLoop?: boolean

    /**
     * Specifies if the video should play automatically when loaded.
     *
     * @default true
     */
    autoPlay?: boolean

    /**
     * Specifies if video controls are present.
     *
     * @default false
     */
    hasControls?: boolean

    /**
     * Specifies if the video should be muted.
     *
     * @default true
     */
    isMuted?: boolean

    /**
     * Specifies if the video should be played inline.
     *
     * @default true
     */
    playsInline?: boolean

    /**
     * The URL of the video poster when video is unavailable or loading.
     */
    poster?: string

    /**
     * Reference to the root element.
     */
    ref?: Ref<HTMLVideoElement>

    /**
     * The URL of the video to play.
     */
    source?: string

    /**
     * Handler invoked when the video is ready to play.
     */
    onCanPlay?: () => void

    /**
     * Handler invoked when the video ends.
     */
    onEnd?: () => void

    /**
     * Handler invoked when the video is in fullscreen mode.
     *
     * @param isFullscreen `true` if the video is in fullscreen mode, `false`
     *                     otherwise.
     */
    onFullscreenChange?: (isFullscreen: boolean) => void

    /**
     * Handler invoked when the video metadata begins to load.
     */
    onLoadMetadata?: () => void

    /**
     * Handler invoked when the video metadata is loaded.
     */
    onLoadMetadataComplete?: () => void

    /**
     * Handler invoked when the video metadata fails to load.
     */
    onLoadMetadataError?: () => void

    /**
     * Handler invoked when the video is paused.
     */
    onPause?: () => void

    /**
     * Handler invoked when the video is played.
     */
    onPlay?: () => void

    /**
     * Handler invoked when the video size changes.
     *
     * @param size The new size of the video.
     */
    onSizeChange?: (size?: Size.Size) => void

    /**
     * Handler invoked when the video time updates.
     *
     * @param currentTime The current time of the video.
     * @param duration The duration of the video.
     */
    onTimeUpdate?: (currentTime: number, duration: number) => void
  } & Omit<VideoHTMLAttributes<HTMLVideoElement>, 'autoPlay' | 'controls' | 'loop' | 'muted' | 'onCanPlay' | 'onEnded' | 'onPause' | 'onPlay' | 'onTimeUpdate' | 'playsInline' | 'poster'>
}

// #region Development

if (process.env.NODE_ENV === 'development') {
  Video.displayName = 'Video'
}

// #endregion
