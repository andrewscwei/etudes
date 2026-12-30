import { type HTMLAttributes, type MouseEvent, type Ref, useCallback, useLayoutEffect, useRef } from 'react'

import { useDrag } from '../hooks/useDrag.js'
import { useMergedRef } from '../hooks/useMergedRef.js'
import { asComponentDict } from '../utils/asComponentDict.js'
import { asStyleDict } from '../utils/asStyleDict.js'
import { styles } from '../utils/styles.js'
import { Styled } from './Styled.js'

/**
 * A slider with a draggable knob, in horizontal or vertical orientation.
 *   - The size of the slider comes from its CSS, while the size of the knob is
 *     set via `knobWidth` and `knobHeight` and does not affect the slider
 *   - The label is only rendered if `formatLabel` is provided
 *
 * ```tsx
 * <Slider>
 *   <Slider.Track/>         // Track template, on either side of the knob
 *   <Slider.KnobContainer/> // Container of the knob
 *   <Slider.Knob/>          // Draggable knob
 *   <Slider.Label/>         // Label inside the knob
 * </Slider>
 * ```
 *
 * @exports Slider.DataAttributes Names of the data attributes.
 * @exports Slider.Knob Component for the knob.
 * @exports Slider.KnobContainer Component for the container of the knob.
 * @exports Slider.Label Component for the label on the knob.
 * @exports Slider.Track Component for the slide track on either side of the
 *                       knob.
 */
export function Slider({
  ref,
  children,
  knobHeight = 30,
  knobPadding = 0,
  knobWidth = 30,
  orientation = 'vertical',
  position = 0,
  trackPadding = 0,
  isClipped = false,
  isInverted = false,
  isTrackInteractive = true,
  formatLabel,
  onChange,
  onDragEnd,
  onDragStart,
  ...props
}: Readonly<Slider.Props>) {
  const components = asComponentDict(children, {
    knob: Slider.Knob,
    knobContainer: Slider.KnobContainer,
    label: Slider.Label,
    track: Slider.Track,
  })

  const rootRef = useRef<HTMLDivElement>(null)
  const setRootRef = useMergedRef(ref, rootRef)
  const bodyRef = useRef<HTMLDivElement>(null)
  const knobContainerRef = useRef<HTMLButtonElement>(null)
  const startTrackRef = useRef<HTMLDivElement>(null)
  const endTrackRef = useRef<HTMLDivElement>(null)
  const positionRef = useRef(position)
  const isDraggingRef = useRef(false)

  const setDragRef = useDrag({
    onDragEnd: () => {
      suppressTransitions(false)

      isDraggingRef.current = false
      rootRef.current?.toggleAttribute(Slider.DataAttributes.dragging, false)
      knobContainerRef.current?.toggleAttribute(Slider.DataAttributes.dragging, false)

      onChange?.(positionRef.current, false)
      onDragEnd?.()
    },
    onDragMove: ({ x, y }) => {
      updatePosition(withDraggedValue(positionRef.current, x, y), true)

      isDraggingRef.current = true
      rootRef.current?.toggleAttribute(Slider.DataAttributes.dragging, true)
      knobContainerRef.current?.toggleAttribute(Slider.DataAttributes.dragging, true)
    },
    onDragStart: () => {
      suppressTransitions(true)

      isDraggingRef.current = true
      rootRef.current?.toggleAttribute(Slider.DataAttributes.dragging, true)
      knobContainerRef.current?.toggleAttribute(Slider.DataAttributes.dragging, true)

      onDragStart?.()
    },
  })

  const setKnobContainerRef = useMergedRef(knobContainerRef, setDragRef)

  const withDraggedValue = useCallback((pos: number, dx: number, dy: number) => {
    const body = bodyRef.current
    if (!body) return pos

    const { height, width } = body.getBoundingClientRect()
    const vPos = mapValuePositionToVisualPosition(pos, isInverted)

    switch (orientation) {
      case 'horizontal': {
        const maxWidth = isClipped ? width - knobWidth : width
        if (maxWidth <= 0) return pos

        const newX = vPos * maxWidth + dx
        const newVPos = clamped(newX / maxWidth)

        return mapVisualPositionToValuePosition(newVPos, isInverted)
      }
      case 'vertical': {
        const maxHeight = isClipped ? height - knobHeight : height
        if (maxHeight <= 0) return pos

        const newY = vPos * maxHeight + dy
        const newVPos = clamped(newY / maxHeight)

        return mapVisualPositionToValuePosition(newVPos, isInverted)
      }
      default:
        console.error(`[etudes::Slider] Invalid orientation: ${orientation}`)

        return NaN
    }
  }, [isClipped, isInverted, knobHeight, knobWidth, orientation])

  const applyPosition = useCallback((pos: number) => {
    const vPos = mapValuePositionToVisualPosition(pos, isInverted)
    const knob = knobContainerRef.current
    const startTrack = startTrackRef.current
    const endTrack = endTrackRef.current
    const computeTrackOffset = (size: number) => `${trackPadding <= 0 ? 0 : size * 0.5}px - ${trackPadding}px`

    switch (orientation) {
      case 'horizontal':
        if (knob) knob.style.left = isClipped ? `calc(${vPos * 100}% + ${knobWidth * 0.5 - vPos * knobWidth}px)` : `${vPos * 100}%`
        if (startTrack) startTrack.style.width = `calc(${vPos * 100}% - ${computeTrackOffset(knobWidth)})`
        if (endTrack) endTrack.style.width = `calc(${(1 - vPos) * 100}% - ${computeTrackOffset(knobWidth)})`

        break
      case 'vertical':
        if (knob) knob.style.top = isClipped ? `calc(${vPos * 100}% + ${knobHeight * 0.5 - vPos * knobHeight}px)` : `${vPos * 100}%`
        if (startTrack) startTrack.style.height = `calc(${vPos * 100}% - ${computeTrackOffset(knobHeight)})`
        if (endTrack) endTrack.style.height = `calc(${(1 - vPos) * 100}% - ${computeTrackOffset(knobHeight)})`

        break
      default:
        break
    }
  }, [isClipped, isInverted, knobHeight, knobWidth, orientation, trackPadding])

  const updatePosition = useCallback((pos: number, dragging: boolean) => {
    if (pos === positionRef.current) return

    positionRef.current = pos
    applyPosition(pos)
    onChange?.(pos, dragging)
  }, [applyPosition, onChange])

  const suppressTransitions = useCallback((suppressed: boolean) => {
    const value = suppressed ? 'none' : ''

    for (const el of [knobContainerRef.current, startTrackRef.current, endTrackRef.current]) {
      if (el) el.style.transition = value
    }
  }, [])

  const handleTrackClick = useCallback((event: MouseEvent) => {
    if (!isTrackInteractive) return

    const body = bodyRef.current
    if (!body) return

    const rect = body.getBoundingClientRect()
    let newVPos: number

    switch (orientation) {
      case 'horizontal': {
        const knobSize = isClipped ? knobWidth : 0
        const maxWidth = rect.width - knobSize
        if (maxWidth <= 0) return

        newVPos = (event.clientX - rect.left - knobSize * 0.5) / maxWidth

        break
      }
      case 'vertical': {
        const knobSize = isClipped ? knobHeight : 0
        const maxHeight = rect.height - knobSize
        if (maxHeight <= 0) return

        newVPos = (event.clientY - rect.top - knobSize * 0.5) / maxHeight

        break
      }
      default:
        console.error(`[etudes::Slider] Invalid orientation: ${orientation}`)

        return
    }

    updatePosition(mapVisualPositionToValuePosition(clamped(newVPos), isInverted), false)
  }, [isClipped, isInverted, isTrackInteractive, knobHeight, knobWidth, orientation, updatePosition])

  useLayoutEffect(() => {
    if (isDraggingRef.current) return

    positionRef.current = position
    applyPosition(position)
  }, [applyPosition, position])

  useLayoutEffect(() => {
    applyPosition(positionRef.current)
  }, [applyPosition])

  const isAtEnd = isInverted ? position === 0 : position === 1
  const isAtStart = isInverted ? position === 1 : position === 0
  const fixedStyles = getFixedStyles({ knobHeight, knobPadding, knobWidth, orientation, isTrackInteractive })

  return (
    <div
      {...props}
      ref={setRootRef}
      aria-orientation={orientation}
      aria-valuenow={position}
      {...{
        [Slider.DataAttributes.atEnd]: isAtEnd ? '' : undefined,
        [Slider.DataAttributes.atStart]: isAtStart ? '' : undefined,
        [Slider.DataAttributes.orientation]: orientation,
      }}
      role='slider'
    >
      <div
        key={orientation}
        ref={bodyRef}
        style={fixedStyles.body}
      >
        <Styled
          ref={startTrackRef}
          style={styles(fixedStyles.track, orientation === 'vertical' ? { top: '0' } : { left: '0' })}
          {...{ [Slider.DataAttributes.side]: isInverted ? 'end' : 'start' }}
          element={components.track ?? <Slider.Track/>}
          onClick={handleTrackClick}
        >
          <div style={fixedStyles.trackHitBox}/>
        </Styled>
        <Styled
          ref={endTrackRef}
          style={styles(fixedStyles.track, orientation === 'vertical' ? { bottom: '0' } : { right: '0' })}
          {...{ [Slider.DataAttributes.side]: isInverted ? 'start' : 'end' }}
          element={components.track ?? <Slider.Track/>}
          onClick={handleTrackClick}
        >
          <div style={fixedStyles.trackHitBox}/>
        </Styled>
        <Styled
          ref={setKnobContainerRef}
          style={fixedStyles.knobContainer}
          element={components.knobContainer ?? <Slider.KnobContainer/>}
        >
          <Styled
            style={styles(fixedStyles.knob)}
            element={components.knob ?? <Slider.Knob/>}
          >
            <div style={fixedStyles.knobHitBox}/>
            {formatLabel && (
              <Styled
                style={styles(fixedStyles.label)}
                element={components.label ?? <Slider.Label/>}
              >
                {formatLabel(position)}
              </Styled>
            )}
          </Styled>
        </Styled>
      </div>
    </div>
  )
}

export namespace Slider {
  /**
   * Names of the data attributes set by {@link Slider}.
   */
  export const DataAttributes = {
    atEnd: 'data-at-end',
    atStart: 'data-at-start',
    dragging: 'data-dragging',
    orientation: 'data-orientation',
    side: 'data-side',
  } as const

  /**
   * Type describing the orientation of {@link Slider}.
   */
  export type Orientation = 'horizontal' | 'vertical'

  /**
   * Type describing the props of {@link Slider}.
   */
  export type Props = {
    /**
     * Reference to the root element.
     */
    ref?: Ref<HTMLDivElement>

    /**
     * Specifies if the knob is clipped to the track.
     *
     * @default false
     */
    isClipped?: boolean

    /**
     * By default the position is a value from 0 - 1, 0 being the start of the
     * slider and 1 being the end. Switching on this flag inverts this behavior,
     * where 0 becomes the end of the slider and 1 being the start.
     *
     * @default false
     */
    isInverted?: boolean

    /**
     * Specifies if the track is clickable to set the position of the knob.
     *
     * @default true
     */
    isTrackInteractive?: boolean

    /**
     * Padding between the track and the knob in pixels.
     *
     * @default 0
     */
    trackPadding?: number

    /**
     * Height of the knob in pixels.
     *
     * @default 30
     */
    knobHeight?: number

    /**
     * Invisible padding around the knob in pixels, helps expand its hit box.
     *
     * @default 0
     */
    knobPadding?: number

    /**
     * Width of the knob in pixels.
     *
     * @default 30
     */
    knobWidth?: number

    /**
     * Orientation of the slider.
     *
     * @default 'vertical'
     */
    orientation?: Orientation

    /**
     * The current position.
     *
     * @default 0
     */
    position?: number

    /**
     * A function that formats the position to be displayed as the slider label.
     * If not provided, no label will be rendered.
     *
     * @param position The current slider position.
     *
     * @returns The formatted string.
     */
    formatLabel?: (position: number) => string

    /**
     * Handler invoked when position changes.
     *
     * @param position The current slider position.
     * @param isDragging Specifies if the position change is due to dragging.
     */
    onChange?: (position: number, isDragging: boolean) => void

    /**
     * Handler invoked when dragging ends.
     */
    onDragEnd?: () => void

    /**
     * Handler invoked when dragging begins.
     */
    onDragStart?: () => void
  } & Omit<HTMLAttributes<HTMLDivElement>, 'aria-orientation' | 'aria-valuenow' | 'onChange' | 'role'>

  /**
   * Component for the slide track on either side of the knob of a
   * {@link Slider}.
   */
  export const Track = ({ ...props }: HTMLAttributes<HTMLDivElement>) => (
    <div {...props}/>
  )

  /**
   * Component for the knob of a {@link Slider}.
   */
  export const Knob = ({ ...props }: HTMLAttributes<HTMLDivElement>) => (
    <div {...props}/>
  )

  /**
   * Component for the container of the knob of a {@link Slider}.
   */
  export const KnobContainer = ({ ...props }: HTMLAttributes<HTMLButtonElement>) => (
    <button type='button' {...props}/>
  )

  /**
   * Component for the label on the knob of a {@link Slider}.
   */
  export const Label = ({ ...props }: HTMLAttributes<HTMLDivElement>) => (
    <div {...props}/>
  )
}

// #region Styles

function getFixedStyles({ knobHeight = 0, knobPadding = 0, knobWidth = 0, orientation = 'vertical', isTrackInteractive = true }) {
  return asStyleDict({
    body: {
      height: '100%',
      position: 'relative',
      width: '100%',
    },
    knob: {
      height: `${knobHeight}px`,
      width: `${knobWidth}px`,
    },
    knobContainer: {
      background: 'none',
      border: 'none',
      outline: 'none',
      position: 'absolute',
      transform: 'translate(-50%, -50%)',
      zIndex: '1',
      ...orientation === 'vertical' ? { left: '50%' } : { top: '50%' },
    },
    knobHitBox: {
      background: 'none',
      height: `calc(100% + ${knobPadding * 2}px)`,
      left: `-${knobPadding}px`,
      padding: `${knobPadding}px`,
      position: 'absolute',
      top: `-${knobPadding}px`,
      width: `calc(100% + ${knobPadding * 2}px)`,
    },
    label: {
      pointerEvents: 'none',
      userSelect: 'none',
    },
    track: {
      cursor: isTrackInteractive ? 'pointer' : 'auto',
      pointerEvents: isTrackInteractive ? 'auto' : 'none',
      position: 'absolute',
      ...orientation === 'vertical' ? {
        left: '0',
        margin: '0 auto',
        right: '0',
        width: '100%',
      } : {
        bottom: '0',
        height: '100%',
        margin: 'auto 0',
        top: '0',
      },
    },
    trackHitBox: {
      height: '100%',
      minHeight: '20px',
      minWidth: '20px',
      position: 'absolute',
      transform: orientation === 'horizontal' ? 'translate(0, -50%)' : 'translate(-50%, 0)',
      width: '100%',
      ...orientation === 'horizontal' ? { left: '0', top: '50%' } : { left: '50%', top: '0' },
    },
  })
}

// #endregion

// #region Utilities

function mapVisualPositionToValuePosition(vPos: number, isInverted: boolean) {
  return isInverted ? 1 - vPos : vPos
}

function mapValuePositionToVisualPosition(pos: number, isInverted: boolean) {
  return isInverted ? 1 - pos : pos
}

function clamped(value: number, max: number = 1, min: number = 0): number {
  return Math.max(min, Math.min(max, value))
}

// #endregion

// #region Development

if (process.env.NODE_ENV === 'development') {
  Slider.displayName = 'Slider'
  Slider.Track.displayName = 'Slider.Track'
  Slider.Knob.displayName = 'Slider.Knob'
  Slider.KnobContainer.displayName = 'Slider.KnobContainer'
  Slider.Label.displayName = 'Slider.Label'
}

// #endregion
