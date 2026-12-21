import { type HTMLAttributes, type Ref, useState } from 'react'
import { Size } from 'spase'

import { useMergedRef } from '../hooks/useMergedRef.js'
import { useRect } from '../hooks/useRect.js'
import { asComponentDict } from '../utils/asComponentDict.js'
import { asStyleDict } from '../utils/asStyleDict.js'
import { styles } from '../utils/styles.js'
import { Picture } from './Picture.js'
import { Styled } from './Styled.js'

/**
 * A component that displays an image with a fixed aspect ratio. The image is
 * centered and cropped to fit the container.
 *
 * ```tsx
 * <CoverImage>
 *   <CoverImage.Viewport/> // Optional overlay matching the image's size
 *   <CoverImage.Content/>  // Optional content on top of the container
 * </CoverImage>
 * ```
 *
 * @exports CoverImage.Content Component for optional content on top of the
 *                             container.
 * @exports CoverImage.Viewport Component for an optional overlay matching the
 *                              size and position of the image.
 */
export function CoverImage({
  ref,
  style,
  alt,
  aspectRatio = NaN,
  children,
  loadingMode,
  source,
  onError,
  onLoad,
  onLoadStart,
  ...props
}: Readonly<CoverImage.Props>) {
  const components = asComponentDict(children, {
    content: CoverImage.Content,
    viewport: CoverImage.Viewport,
  })

  const [intrinsicAspectRatio, setIntrinsicAspectRatio] = useState(NaN)

  const { ref: setRectRef, rect: rootRect } = useRect<HTMLDivElement>()
  const setRootRef = useMergedRef(ref, setRectRef)

  const handleSizeChange = (sz?: Size.Size) => {
    setIntrinsicAspectRatio(sz ? sz.width / sz.height : NaN)
  }

  const resolvedAspectRatio = isNaN(aspectRatio) ? intrinsicAspectRatio : aspectRatio
  const rootAspectRatio = rootRect.width / rootRect.height

  const imageSize = Size.make(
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
      ref={setRootRef}
      style={styles(style, FIXED_STYLES.root)}
    >
      <Picture
        style={styles(FIXED_STYLES.viewport, {
          height: `${imageSize.height}px`,
          maxWidth: 'unset',
          width: `${imageSize.width}px`,
        })}
        alt={alt}
        source={source}
        onError={onError}
        onLoad={onLoad}
        onLoadStart={onLoadStart}
        onSizeChange={size => handleSizeChange(size)}
      />
      {components.viewport && (
        <Styled
          style={styles(FIXED_STYLES.viewport, {
            height: `${imageSize.height}px`,
            pointerEvents: 'none',
            width: `${imageSize.width}px`,
          })}
          element={components.viewport}
        />
      )}
      {components.content}
    </div>
  )
}

export namespace CoverImage {
  /**
   * Type describing the props of {@link CoverImage}.
   */
  export type Props = {
    /**
     * Reference to the root element.
     */
    ref?: Ref<HTMLDivElement>

    /**
     * The known aspect ratio of the image, expressed by width / height. If
     * unprovided, it will be inferred after loading the image.
     *
     * @default NaN
     */
    aspectRatio?: number
  } & Omit<HTMLAttributes<HTMLDivElement>, 'onLoadStart'> & Pick<Picture.Props, 'alt' | 'loadingMode' | 'onError' | 'onLoad' | 'onLoadStart' | 'source'>

  /**
   * Component for optional content inside a {@link CoverImage}.
   */
  export const Content = ({ children, ...props }: HTMLAttributes<HTMLDivElement>) => (
    <div {...props}>
      {children}
    </div>
  )

  /**
   * Component for the viewport of a {@link CoverImage}.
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
  CoverImage.displayName = 'CoverImage'
  CoverImage.Content.displayName = 'CoverImage.Content'
  CoverImage.Viewport.displayName = 'CoverImage.Viewport'
}

// #endregion
