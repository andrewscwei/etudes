import { type HTMLAttributes, type Ref, useState } from 'react'
import { Size } from 'spase'

import { useMergedRef } from '../hooks/useMergedRef.js'
import { useRect } from '../hooks/useRect.js'
import { asComponentDict } from '../utils/asComponentDict.js'
import { asStyleDict } from '../utils/asStyleDict.js'
import { styles } from '../utils/styles.js'
import { Styled } from './Styled.js'
import { Video } from './Video.js'

/**
 * A component that displays a video with a fixed aspect ratio. The video is
 * centered and cropped to fit the container.
 *
 * ```tsx
 * <CoverVideo>
 *   <CoverVideo.Viewport/> // Optional overlay matching the video's size
 *   <CoverVideo.Content/>  // Optional content on top of the container
 * </CoverVideo>
 * ```
 *
 * @exports CoverVideo.Content Component for optional content on top of the
 *                             container.
 * @exports CoverVideo.Viewport Component for an optional overlay matching the
 *                              size and position of the video.
 */
export function CoverVideo({
  className,
  ref,
  style,
  aspectRatio = NaN,
  autoLoop,
  autoPlay,
  children,
  playsInline,
  poster,
  source,
  hasControls,
  isMuted,
  onCanPlay,
  onEnd,
  onFullscreenChange,
  onLoadMetadata,
  onLoadMetadataComplete,
  onLoadMetadataError,
  onPause,
  onPlay,
  onSizeChange,
  ...props
}: Readonly<CoverVideo.Props>) {
  const components = asComponentDict(children, {
    content: CoverVideo.Content,
    viewport: CoverVideo.Viewport,
  })

  const [intrinsicAspectRatio, setIntrinsicAspectRatio] = useState(NaN)

  const { ref: setRectRef, rect: rootRect } = useRect<HTMLDivElement>()
  const setRootRef = useMergedRef(ref, setRectRef)

  const handleSizeChange = (sz?: Size.Size) => {
    setIntrinsicAspectRatio(sz ? sz.width / sz.height : NaN)
    onSizeChange?.(sz)
  }

  const resolvedAspectRatio = isNaN(aspectRatio) ? intrinsicAspectRatio : aspectRatio
  const rootAspectRatio = rootRect.width / rootRect.height

  const videoSize = Size.make(
    rootAspectRatio > 1
      ? Math.max(rootRect.width, rootRect.height * resolvedAspectRatio)
      : Math.max(rootRect.width, (Math.max(rootRect.height, rootRect.width / resolvedAspectRatio)) * resolvedAspectRatio),
    rootAspectRatio > 1
      ? Math.max(rootRect.height, Math.max(rootRect.width, rootRect.height * resolvedAspectRatio) / resolvedAspectRatio)
      : Math.max(rootRect.height, rootRect.width / resolvedAspectRatio),
  )

  return (
    <div
      {...props}
      className={className}
      ref={setRootRef}
      style={styles(style, FIXED_STYLES.root)}
    >
      <Video
        style={styles(FIXED_STYLES.viewport, {
          height: `${videoSize.height}px`,
          maxWidth: 'unset',
          width: `${videoSize.width}px`,
        })}
        autoLoop={autoLoop}
        autoPlay={autoPlay}
        playsInline={playsInline}
        poster={poster}
        source={source}
        hasControls={hasControls}
        isMuted={isMuted}
        onCanPlay={onCanPlay}
        onEnd={onEnd}
        onFullscreenChange={onFullscreenChange}
        onLoadMetadata={onLoadMetadata}
        onLoadMetadataComplete={onLoadMetadataComplete}
        onLoadMetadataError={onLoadMetadataError}
        onPause={onPause}
        onPlay={onPlay}
        onSizeChange={size => handleSizeChange(size)}
      />
      {components.viewport && (
        <Styled
          style={styles(FIXED_STYLES.viewport, {
            height: `${videoSize.height}px`,
            pointerEvents: 'none',
            width: `${videoSize.width}px`,
          })}
          element={components.viewport}
        />
      )}
      {components.content}
    </div>
  )
}

export namespace CoverVideo {
  /**
   * Type describing the props of {@link CoverVideo}.
   */
  export type Props = {
    /**
     * Reference to the root element.
     */
    ref?: Ref<HTMLDivElement>

    /**
     * The known aspect ratio of the video, expressed by width / height. If
     * unprovided, it will be inferred after loading the video.
     *
     * @default NaN
     */
    aspectRatio?: number
  } & Omit<HTMLAttributes<HTMLDivElement>, 'onCanPlay' | 'onPause' | 'onPlay'> & Pick<Video.Props, 'autoLoop' | 'autoPlay' | 'hasControls' | 'isMuted' | 'onCanPlay' | 'onEnd' | 'onFullscreenChange' | 'onLoadMetadata' | 'onLoadMetadataComplete' | 'onLoadMetadataError' | 'onPause' | 'onPlay' | 'onSizeChange' | 'playsInline' | 'poster' | 'source'>

  /**
   * Component for optional content inside a {@link CoverVideo}.
   */
  export const Content = ({ children, ...props }: HTMLAttributes<HTMLDivElement>) => (
    <div {...props}>
      {children}
    </div>
  )

  /**
   * Component for the viewport of a {@link CoverVideo}.
   */
  export const Viewport = ({ children, ...props }: HTMLAttributes<HTMLDivElement>) => (
    <div {...props}>
      {children}
    </div>
  )
}

// #region Styles

const FIXED_STYLES = asStyleDict({
  root: {
    overflow: 'hidden',
  },
  viewport: {
    left: '50%',
    position: 'absolute',
    top: '50%',
    transform: 'translate(-50%, -50%)',
  },
})

// #endregion

// #region Development

if (process.env.NODE_ENV === 'development') {
  CoverVideo.displayName = 'CoverVideo'
  CoverVideo.Content.displayName = 'CoverVideo.Content'
  CoverVideo.Viewport.displayName = 'CoverVideo.Viewport'
}

// #endregion
