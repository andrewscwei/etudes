import { type HTMLAttributes, type Ref, useCallback, useMemo, useState } from 'react'
import { Rect, type Size } from 'spase'

import { useRect } from '../hooks/useRect.js'
import { asComponentDict } from '../utils/asComponentDict.js'
import { asStyleDict } from '../utils/asStyleDict.js'
import { styles } from '../utils/styles.js'
import { Panorama } from './Panorama.js'
import { Styled } from './Styled.js'

/**
 * A slider for a {@link Panorama}, showing the full panorama image with a
 * reticle marking the current field of view. All parts receive `data-dragging`
 * while the slider is dragged.
 *
 * ```tsx
 * <PanoramaSlider>
 *   <PanoramaSlider.Track/>     // Track template, either side of the reticle
 *   <PanoramaSlider.Reticle/>   // Marks the FOV of the backing panorama
 *   <PanoramaSlider.Indicator/> // Active indicator
 * </PanoramaSlider>
 * ```
 *
 * @exports PanoramaSlider.DataAttributes Names of the data attributes.
 * @exports PanoramaSlider.Indicator Component for the active indicator.
 * @exports PanoramaSlider.Reticle Component for the reticle that indicates the
 *                                 FOV of the backing {@link Panorama}.
 * @exports PanoramaSlider.Track Component for the track on either side of the
 *                               reticle.
 */
export function PanoramaSlider({
  ref,
  style,
  angle = 0,
  autoDimension = 'width',
  children,
  fov,
  speed = 1,
  src,
  viewportSize,
  zeroAnchor = 0,
  onAngleChange,
  onDragEnd,
  onDragStart,
  onImageSizeChange,
  onLoadImageComplete,
  onLoadImageError,
  onLoadImageStart,
  onPositionChange,
  ...props
}: Readonly<PanoramaSlider.Props>) {
  const components = asComponentDict(children, {
    indicator: PanoramaSlider.Indicator,
    reticle: PanoramaSlider.Reticle,
    track: PanoramaSlider.Track,
  })

  const [imageSize, setImageSize] = useState<Size.Size | undefined>()
  const [isDragging, setIsDragging] = useState(false)

  const { ref: setRectRef, rect: panoramaRect } = useRect()

  const aspectRatio = imageSize && imageSize.height !== 0 ? imageSize.width / imageSize.height : 0
  const reticleDeg = Math.min(360, Math.max(0, fov ?? (viewportSize ? viewportSize.width / (viewportSize.height * aspectRatio) * 360 : 0)))
  const reticleWidth = panoramaRect.width * (reticleDeg / 360)

  const adjustedZeroAnchor = useMemo(() => {
    if (panoramaRect.width <= 0) return zeroAnchor

    return ((panoramaRect.width - reticleWidth) * 0.5 + zeroAnchor * reticleWidth) / panoramaRect.width
  }, [panoramaRect.width, reticleWidth, zeroAnchor])

  const handleDragStart = useCallback(() => {
    setIsDragging(true)
    onDragStart?.()
  }, [onDragStart])

  const handleDragEnd = useCallback(() => {
    setIsDragging(false)
    onDragEnd?.()
  }, [onDragEnd])

  const dataAttributes = {
    [PanoramaSlider.DataAttributes.dragging]: isDragging ? '' : undefined,
  }
  const fixedStyles = getFixedStyles({ aspectRatio, autoDimension, panoramaRect, reticleWidth })

  return (
    <div
      {...props}
      {...dataAttributes}
      ref={ref}
      style={styles(style, fixedStyles.root)}
    >
      <Panorama
        ref={setRectRef}
        style={fixedStyles.panorama}
        angle={angle}
        speed={speed}
        src={src}
        zeroAnchor={adjustedZeroAnchor}
        onAngleChange={onAngleChange}
        onDragEnd={handleDragEnd}
        onDragStart={handleDragStart}
        onImageSizeChange={setImageSize}
        onLoadImageComplete={onLoadImageComplete}
        onLoadImageError={onLoadImageError}
        onLoadImageStart={onLoadImageStart}
        onPositionChange={onPositionChange}
      />
      <div style={fixedStyles.body}>
        <div style={fixedStyles.controls}>
          <Styled {...dataAttributes} style={fixedStyles.track} element={components.track ?? <PanoramaSlider.Track/>}/>
          <Styled {...dataAttributes} style={fixedStyles.reticle} element={components.reticle ?? <PanoramaSlider.Reticle/>}/>
          <Styled {...dataAttributes} style={fixedStyles.track} element={components.track ?? <PanoramaSlider.Track/>}/>
        </div>
      </div>
      <Styled {...dataAttributes} style={fixedStyles.indicator} element={components.indicator ?? <PanoramaSlider.Indicator/>}/>
    </div>
  )
}

export namespace PanoramaSlider {
  /**
   * Names of the data attributes set by {@link PanoramaSlider}.
   */
  export const DataAttributes = {
    dragging: 'data-dragging',
  } as const

  /**
   * Type describing the props of {@link PanoramaSlider}.
   */
  export type Props = {
    /**
     * Reference to the root element.
     */
    ref?: Ref<HTMLDivElement>

    /**
     * Field-of-view (0.0 - 360.0 degrees, inclusive) that represents the size
     * of the reticle. 360 indicates the reticle covers the entire image. If
     * this is unspecified, the component will attempt to automatically
     * calculate the FOV using the `viewportSize` prop.
     */
    fov?: number

    /**
     * Specifies which length (width or height) should be automatically
     * calculated. The counterpart must be known (if `width` is specified here,
     * the component's height must be known, i.e. it is specified in the CSS).
     *
     * @default 'width'
     */
    autoDimension?: 'height' | 'width'

    /**
     * Size of the viewport that this component is controlling. A viewport can
     * be thought of as a DOM element containing an aspect-filled image. This is
     * used to automatically calculate the FOV if `fov` prop is not specified.
     * If it is, this prop is ignored.
     */
    viewportSize?: Size.Size
  } & Panorama.Props

  /**
   * Component for the active indicator of a {@link PanoramaSlider}.
   */
  export const Indicator = ({ ...props }: HTMLAttributes<HTMLDivElement>) => (
    <div {...props}/>
  )

  /**
   * Component for the active reticle of a {@link PanoramaSlider}.
   */
  export const Reticle = ({ ...props }: HTMLAttributes<HTMLDivElement>) => (
    <div {...props}/>
  )

  /**
   * Component for the slide track of a {@link PanoramaSlider}.
   */
  export const Track = ({ ...props }: HTMLAttributes<HTMLDivElement>) => (
    <div {...props}/>
  )
}

// #region Styles

function getFixedStyles({ aspectRatio = 0, autoDimension = 'width', panoramaRect = Rect.zero, reticleWidth = 0 }) {
  return asStyleDict({
    body: {
      height: '100%',
      left: '0',
      overflow: 'hidden',
      pointerEvents: 'none',
      position: 'absolute',
      top: '0',
      width: '100%',
    },
    controls: {
      alignItems: 'center',
      display: 'flex',
      height: '100%',
      justifyContent: 'flex-start',
      left: '0',
      overflow: 'visible',
      position: 'absolute',
      top: '0',
      width: '100%',
    },
    indicator: {
      width: `${reticleWidth}px`,
    },
    panorama: {
      height: '100%',
      width: '100%',
    },
    reticle: {
      width: `${reticleWidth}px`,
    },
    root: {
      ...autoDimension === 'width' ? {
        width: `${panoramaRect.height * aspectRatio}px`,
      } : {
        height: `${panoramaRect.width / aspectRatio}px`,
      },
    },
    track: {
      flex: '1 0 auto',
    },
  })
}

// #endregion

// #region Development

if (process.env.NODE_ENV === 'development') {
  PanoramaSlider.displayName = 'PanoramaSlider'
  PanoramaSlider.Indicator.displayName = 'PanoramaSlider.Indicator'
  PanoramaSlider.Reticle.displayName = 'PanoramaSlider.Reticle'
  PanoramaSlider.Track.displayName = 'PanoramaSlider.Track'
}

// #endregion
