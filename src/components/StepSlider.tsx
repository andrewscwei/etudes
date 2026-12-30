import { type HTMLAttributes, type MouseEvent, type Ref, useCallback, useLayoutEffect, useMemo, useRef } from 'react'
import { Rect } from 'spase'

import { useDrag } from '../hooks/useDrag.js'
import { useMergedRef } from '../hooks/useMergedRef.js'
import { useRect } from '../hooks/useRect.js'
import { asComponentDict } from '../utils/asComponentDict.js'
import { asStyleDict } from '../utils/asStyleDict.js'
import { styles } from '../utils/styles.js'
import { Styled } from './Styled.js'

/**
 * A slider whose knob snaps to one of a set of predefined points ("steps") on
 * drag release, in horizontal or vertical orientation.
 *   - The current step is controlled via `index`; feed the value reported by
 *     `onIndexChange` back into it to persist changes
 *   - While dragging, the slider still reports a position between 0 and 1,
 *     inclusive
 *   - The size of the slider comes from its CSS, while the size of the knob is
 *     set via `knobWidth` and `knobHeight` and does not affect the slider
 *   - The label is only rendered if `labelProvider` is provided
 *
 * ```tsx
 * <StepSlider>
 *   <StepSlider.Track/>         // Track template, on either side of the knob
 *   <StepSlider.KnobContainer/> // Container of the knob
 *   <StepSlider.Knob/>          // Draggable knob
 *   <StepSlider.Label/>         // Label inside the knob
 * </StepSlider>
 * ```
 *
 * @exports StepSlider.DataAttributes Names of the data attributes.
 * @exports StepSlider.Knob Component for the knob.
 * @exports StepSlider.KnobContainer Component for the container of the knob.
 * @exports StepSlider.Label Component for the label on the knob.
 * @exports StepSlider.Track Component for the slide track on either side of the
 *                           knob.
 */
export function StepSlider({
  ref,
  children,
  index = 0,
  knobHeight = 30,
  knobPadding = 0,
  knobWidth = 30,
  orientation = 'vertical',
  steps = DEFAULT_STEPS,
  trackPadding = 0,
  isClipped = false,
  isInverted = false,
  isTrackInteractive = true,
  formatLabel: labelProvider,
  onDragEnd,
  onDragStart,
  onIndexChange,
  onPositionChange,
  ...props
}: StepSlider.Props) {
  const components = asComponentDict(children, {
    knob: StepSlider.Knob,
    knobContainer: StepSlider.KnobContainer,
    label: StepSlider.Label,
    track: StepSlider.Track,
  })

  const rootRef = useRef<HTMLDivElement>(null)
  const setRootRef = useMergedRef(ref, rootRef)
  const knobContainerRef = useRef<HTMLButtonElement>(null)
  const startTrackRef = useRef<HTMLDivElement>(null)
  const endTrackRef = useRef<HTMLDivElement>(null)
  const positionRef = useRef(getPositionAt(index, steps))
  const indexRef = useRef(index)
  const isDraggingRef = useRef(false)

  const { ref: setRectRef, rect: bodyRect } = useRect<HTMLDivElement>()

  const setDragRef = useDrag({
    onDragEnd: () => {
      suppressTransitions(false)

      isDraggingRef.current = false
      rootRef.current?.toggleAttribute(StepSlider.DataAttributes.dragging, false)
      knobContainerRef.current?.toggleAttribute(StepSlider.DataAttributes.dragging, false)

      const nearestIndex = getNearestIndexByPosition(positionRef.current, steps)
      const nearestPosition = getPositionAt(nearestIndex, steps)
      positionRef.current = nearestPosition
      indexRef.current = nearestIndex

      applyPosition(nearestPosition)

      onPositionChange?.(nearestPosition, false)
      onIndexChange?.(nearestIndex, false)
      onDragEnd?.()
    },
    onDragMove: ({ x, y }) => {
      const newPosition = withDraggedValue(positionRef.current, x, y)
      const hasChanged = newPosition !== positionRef.current

      if (hasChanged) {
        positionRef.current = newPosition
        applyPosition(newPosition)
        onPositionChange?.(newPosition, true)

        const nearestIndex = getNearestIndexByPosition(newPosition, steps)

        if (nearestIndex !== indexRef.current) {
          indexRef.current = nearestIndex
          onIndexChange?.(nearestIndex, true)
        }
      }

      isDraggingRef.current = true
      rootRef.current?.toggleAttribute(StepSlider.DataAttributes.dragging, true)
      knobContainerRef.current?.toggleAttribute(StepSlider.DataAttributes.dragging, true)
    },
    onDragStart: () => {
      suppressTransitions(true)

      isDraggingRef.current = true
      rootRef.current?.toggleAttribute(StepSlider.DataAttributes.dragging, true)
      knobContainerRef.current?.toggleAttribute(StepSlider.DataAttributes.dragging, true)

      onDragStart?.()
    },
  })

  const setKnobContainerRef = useMergedRef(knobContainerRef, setDragRef)

  const withDraggedValue = useCallback((pos: number, dx: number, dy: number) => {
    const vPos = mapValuePositionToVisualPosition(pos, isInverted)

    switch (orientation) {
      case 'horizontal': {
        const maxWidth = isClipped ? bodyRect.width - knobWidth : bodyRect.width
        if (maxWidth <= 0) return pos

        const newX = vPos * maxWidth + dx
        const newVPos = clamped(newX / maxWidth)

        return mapVisualPositionToValuePosition(newVPos, isInverted)
      }
      case 'vertical': {
        const maxHeight = isClipped ? bodyRect.height - knobHeight : bodyRect.height
        if (maxHeight <= 0) return pos

        const newY = vPos * maxHeight + dy
        const newVPos = clamped(newY / maxHeight)

        return mapVisualPositionToValuePosition(newVPos, isInverted)
      }
      default:
        console.error(`[etudes::StepSlider] Invalid orientation: ${orientation}`)

        return NaN
    }
  }, [bodyRect.height, bodyRect.width, isClipped, isInverted, knobHeight, knobWidth, orientation])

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

  const suppressTransitions = useCallback((suppressed: boolean) => {
    const value = suppressed ? 'none' : ''

    for (const el of [knobContainerRef.current, startTrackRef.current, endTrackRef.current]) {
      if (el) el.style.transition = value
    }
  }, [])

  const handleTrackClick = (event: MouseEvent) => {
    if (!isTrackInteractive) return

    const vrect = Rect.fromViewport()
    let newPos: number

    switch (orientation) {
      case 'horizontal': {
        if (bodyRect.width <= 0) return

        const newVPos = (event.clientX + vrect.left - bodyRect.left) / bodyRect.width
        newPos = mapVisualPositionToValuePosition(newVPos, isInverted)
        break
      }
      case 'vertical': {
        if (bodyRect.height <= 0) return

        const newVPos = (event.clientY + vrect.top - bodyRect.top) / bodyRect.height
        newPos = mapVisualPositionToValuePosition(newVPos, isInverted)

        break
      }
      default:
        console.error(`[etudes::StepSlider] Invalid orientation: ${orientation}`)

        return
    }

    const nearestIndex = getNearestIndexByPosition(newPos, steps)
    const newIndex = nearestIndex === indexRef.current
      ? clamped(newPos > positionRef.current ? nearestIndex + 1 : nearestIndex - 1, steps.length - 1)
      : nearestIndex
    const hasChanged = newIndex !== indexRef.current

    if (hasChanged) {
      const newPosition = getPositionAt(newIndex, steps)
      indexRef.current = newIndex
      positionRef.current = newPosition

      applyPosition(newPosition)

      onPositionChange?.(newPosition, false)
      onIndexChange?.(newIndex, false)
    }
  }

  useLayoutEffect(() => {
    if (isDraggingRef.current) return

    const target = getPositionAt(index, steps)
    indexRef.current = index
    positionRef.current = target

    applyPosition(target)
  }, [applyPosition, index, steps])

  const position = getPositionAt(index, steps)
  const isAtEnd = isInverted ? position === 0 : position === 1
  const isAtStart = isInverted ? position === 1 : position === 0
  const fixedStyles = useMemo(() => getFixedStyles({ knobHeight, knobPadding, knobWidth, orientation, isTrackInteractive }), [isTrackInteractive, knobHeight, knobPadding, knobWidth, orientation])

  return (
    <div
      {...props}
      ref={setRootRef}
      aria-orientation={orientation}
      aria-valuenow={index}
      {...{
        [StepSlider.DataAttributes.atEnd]: isAtEnd ? '' : undefined,
        [StepSlider.DataAttributes.atStart]: isAtStart ? '' : undefined,
        [StepSlider.DataAttributes.orientation]: orientation,
      }}
      role='slider'
    >
      <div
        key={orientation}
        ref={setRectRef}
        style={fixedStyles.body}
      >
        <Styled
          ref={startTrackRef}
          style={styles(fixedStyles.track, orientation === 'vertical' ? { top: '0' } : { left: '0' })}
          {...{ [StepSlider.DataAttributes.side]: isInverted ? 'end' : 'start' }}
          element={components.track ?? <StepSlider.Track/>}
          onClick={handleTrackClick}
        >
          <div style={fixedStyles.trackHitBox}/>
        </Styled>
        <Styled
          ref={endTrackRef}
          style={styles(fixedStyles.track, orientation === 'vertical' ? { bottom: '0' } : { right: '0' })}
          {...{ [StepSlider.DataAttributes.side]: isInverted ? 'start' : 'end' }}
          element={components.track ?? <StepSlider.Track/>}
          onClick={handleTrackClick}
        >
          <div style={fixedStyles.trackHitBox}/>
        </Styled>
        <Styled
          ref={setKnobContainerRef}
          style={styles(fixedStyles.knobContainer)}
          element={components.knobContainer ?? <StepSlider.KnobContainer/>}
        >
          <Styled
            style={styles(fixedStyles.knob)}
            element={components.knob ?? <StepSlider.Knob/>}
          >
            <div style={fixedStyles.knobHitBox}/>
            {labelProvider && (
              <Styled
                style={styles(fixedStyles.label)}
                element={components.label ?? <StepSlider.Label/>}
              >
                {labelProvider(position, index)}
              </Styled>
            )}
          </Styled>
        </Styled>
      </div>
    </div>
  )
}

export namespace StepSlider {
  /**
   * Names of the data attributes set by {@link StepSlider}.
   */
  export const DataAttributes = {
    atEnd: 'data-at-end',
    atStart: 'data-at-start',
    dragging: 'data-dragging',
    orientation: 'data-orientation',
    side: 'data-side',
  } as const

  /**
   * Type describing the orientation of {@link StepSlider}.
   */
  export type Orientation = 'horizontal' | 'vertical'

  /**
   * Type describing the props of {@link StepSlider}.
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
     * StepSliderOrientation of the slider.
     *
     * @default 'vertical'
     */
    orientation?: Orientation

    /**
     * An array of step descriptors. A step is a position (0 - 1 inclusive) on
     * the track where the knob should snap to if dragging stops near it. Ensure
     * that there are at least two steps: one for the start of the track and one
     * for the end.
     *
     * @default StepSlider.generateSteps(10)
     */
    steps?: readonly number[]

    /**
     * The current index.
     *
     * @default 0
     */
    index?: number

    /**
     * A function that returns the label to be displayed at a given slider
     * position and closest step index (if steps are provided).
     *
     * @param position The current slider position.
     * @param index The nearest step index (if steps are provided), or -1 if no
     *              steps are provided.
     *
     * @returns The label.
     */
    formatLabel?: (position: number, index: number) => string

    /**
     * Handler invoked when dragging ends.
     */
    onDragEnd?: () => void

    /**
     * Handler invoked when dragging begins.
     */
    onDragStart?: () => void

    /**
     * Handler invoked when the nearest step index changes due to dragging or a
     * track click. While dragging it is invoked with `isDragging` set to
     * `true`; on release (after snapping) and on a track click it is invoked
     * with `isDragging` set to `false`. Emitted right after `onPositionChange`.
     *
     * @param index The current slider index.
     * @param isDragging Specifies if the change is from an in-progress drag.
     */
    onIndexChange?: (index: number, isDragging: boolean) => void

    /**
     * Handler invoked when the continuous position changes due to dragging or a
     * track click. While dragging it is invoked with `isDragging` set to
     * `true`; on release (after snapping) and on a track click it is invoked
     * with `isDragging` set to `false`. Emitted right before `onIndexChange`.
     *
     * @param position The current slider position.
     * @param isDragging Specifies if the change is from an in-progress drag.
     */
    onPositionChange?: (position: number, isDragging: boolean) => void
  } & Omit<HTMLAttributes<HTMLDivElement>, 'aria-valuenow' | 'onChange' | 'role'>

  /**
   * Component for the knob of a {@link StepSlider}.
   */
  export const Knob = ({ ...props }: HTMLAttributes<HTMLDivElement>) => (
    <div {...props}/>
  )

  /**
   * Component for the container of the knob of a {@link StepSlider}.
   */
  export const KnobContainer = ({ ...props }: HTMLAttributes<HTMLButtonElement>) => (
    <button {...props}/>
  )

  /**
   * Component for the label on the knob of a {@link StepSlider}.
   */
  export const Label = ({ ...props }: HTMLAttributes<HTMLDivElement>) => (
    <div {...props}/>
  )

  /**
   * Component for the track of a {@link StepSlider}.
   */
  export const Track = ({ ...props }: HTMLAttributes<HTMLDivElement>) => (
    <div {...props}/>
  )

  /**
   * Generates a set of steps compatible with this component.
   *
   * @param length The number of steps. This must be at least 2 because you must
   *               include the starting and ending points.
   *
   * @returns An array of steps.
   */
  export function generateSteps(length: number): readonly number[] {
    if (length <= 1) {
      console.error('[etudes::StepSlider] `length` value must be greater than or equal to 2')

      return []
    }

    if (Math.round(length) !== length) {
      console.error('[etudes::StepSlider] `length` value must be an integer')

      return []
    }

    const interval = 1 / (length - 1)

    return Array(length).fill(null).map((_, i) => {
      const position = interval * i

      return position
    })
  }
}

const DEFAULT_STEPS = StepSlider.generateSteps(10)

// #region Styles

function getFixedStyles({ knobHeight = 0, knobPadding = 0, knobWidth = 0, orientation = 'vertical', isTrackInteractive = false }) {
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
      transform: 'translate3d(-50%, -50%, 0)',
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
      transform: orientation === 'horizontal' ? 'translate3d(0, -50%, 0)' : 'translate3d(-50%, 0, 0)',
      width: '100%',
    },
  })
}

// #endregion

// #region Utilities

function getNearestIndexByPosition(position: number, steps: readonly number[]): number {
  let index = -1
  let minDelta = NaN

  for (let i = 0, n = steps.length; i < n; i++) {
    const step = getPositionAt(i, steps)

    if (isNaN(step)) continue

    const delta = Math.abs(position - step)

    if (isNaN(minDelta) || delta < minDelta) {
      minDelta = delta
      index = i
    }
  }

  return index
}

function getPositionAt(index: number, steps: readonly number[]): number {
  if (index >= steps.length) return NaN

  return steps[index]
}

function mapVisualPositionToValuePosition(vPos: number, isInverted: boolean): number {
  return isInverted ? 1 - vPos : vPos
}

function mapValuePositionToVisualPosition(pos: number, isInverted: boolean): number {
  return isInverted ? 1 - pos : pos
}

function clamped(value: number, max: number = 1, min: number = 0): number {
  return Math.max(min, Math.min(max, value))
}

// #endregion

// #region Development

if (process.env.NODE_ENV === 'development') {
  StepSlider.displayName = 'StepSlider'
  StepSlider.Track.displayName = 'StepSlider.Track'
  StepSlider.Knob.displayName = 'StepSlider.Knob'
  StepSlider.KnobContainer.displayName = 'StepSlider.KnobContainer'
  StepSlider.Label.displayName = 'StepSlider.Label'
}

// #endregion
