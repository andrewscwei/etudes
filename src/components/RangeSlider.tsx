import isDeepEqual from 'fast-deep-equal/react.js'
import { type HTMLAttributes, type Ref, useCallback, useLayoutEffect, useRef } from 'react'

import { useDrag } from '../hooks/useDrag.js'
import { useMergedRef } from '../hooks/useMergedRef.js'
import { useSize } from '../hooks/useSize.js'
import { asComponentDict } from '../utils/asComponentDict.js'
import { asStyleDict } from '../utils/asStyleDict.js'
import { styles } from '../utils/styles.js'
import { Styled } from './Styled.js'

/**
 * A slider with two knobs that allows the user to select a range of values.
 *   - The label is only rendered if both {@link RangeSlider.Label} and
 *     `formatLabel` are provided
 *
 * ```tsx
 * <RangeSlider>
 *   <RangeSlider.Track/>          // Full track
 *   <RangeSlider.TrackHighlight/> // Highlight between the two knobs
 *   <RangeSlider.KnobContainer/>  // Container template, once per knob
 *   <RangeSlider.Knob/>           // Knob template, once per knob
 *   <RangeSlider.Label/>          // Label template, inside each knob
 * </RangeSlider>
 * ```
 *
 * @exports RangeSlider.DataAttributes Names of the data attributes.
 * @exports RangeSlider.Knob Component for each knob.
 * @exports RangeSlider.KnobContainer Component for the container of each knob.
 * @exports RangeSlider.Label Component for the label inside each knob.
 * @exports RangeSlider.Track Component for the track.
 * @exports RangeSlider.TrackHighlight Component for the highlight between the
 *                                     two knobs.
 */
export function RangeSlider({
  ref,
  children,
  knobHeight = 28,
  knobPadding = 0,
  knobWidth = 40,
  max: maxValue,
  min: minValue,
  orientation = 'vertical',
  range: [startValue, endValue] = [minValue, maxValue],
  steps = -1,
  isClipped = false,
  formatLabel,
  onChange,
  onDragEnd,
  onDragStart,
  ...props
}: RangeSlider.Props) {
  const components = asComponentDict(children, {
    knob: RangeSlider.Knob,
    knobContainer: RangeSlider.KnobContainer,
    label: RangeSlider.Label,
    track: RangeSlider.Track,
    trackHighlight: RangeSlider.TrackHighlight,
  })

  const rootRef = useRef<HTMLDivElement>(null)
  const setRootRef = useMergedRef(ref, rootRef)
  const { ref: setBodyRef, size: bodySize } = useSize<HTMLDivElement>()
  const startKnobContainerRef = useRef<HTMLDivElement>(null)
  const endKnobContainerRef = useRef<HTMLDivElement>(null)
  const trackHighlightRef = useRef<HTMLDivElement>(null)
  const isDraggingStartKnobRef = useRef(false)
  const isDraggingEndKnobRef = useRef(false)
  const startValueRef = useRef(startValue)
  const endValueRef = useRef(endValue)

  const setStartDragRef = useDrag({
    onDragEnd: () => {
      suppressTransitions(startKnobContainerRef.current, false)

      const snapped = breakpoints ? getClosestSteppedValue(startValueRef.current, breakpoints) : startValueRef.current
      startValueRef.current = snapped

      isDraggingStartKnobRef.current = false
      rootRef.current?.toggleAttribute(RangeSlider.DataAttributes.dragging, false)
      startKnobContainerRef.current?.toggleAttribute(RangeSlider.DataAttributes.dragging, false)
      endKnobContainerRef.current?.toggleAttribute(RangeSlider.DataAttributes.dragging, false)

      onChange?.([snapped, endValueRef.current], false)
      onDragEnd?.()
    },
    onDragMove: ({ x, y }) => {
      const newValue = withDraggedStartValue(startValueRef.current, x, y)
      const hasChanged = newValue !== startValueRef.current

      if (hasChanged) {
        startValueRef.current = newValue

        applyRange([newValue, endValueRef.current])
        onChange?.([newValue, endValueRef.current], true)
      }

      isDraggingStartKnobRef.current = true
      rootRef.current?.toggleAttribute(RangeSlider.DataAttributes.dragging, true)
      startKnobContainerRef.current?.toggleAttribute(RangeSlider.DataAttributes.dragging, true)
      endKnobContainerRef.current?.toggleAttribute(RangeSlider.DataAttributes.dragging, false)
    },
    onDragStart: () => {
      suppressTransitions(startKnobContainerRef.current, true)

      isDraggingStartKnobRef.current = true
      rootRef.current?.toggleAttribute(RangeSlider.DataAttributes.dragging, true)
      startKnobContainerRef.current?.toggleAttribute(RangeSlider.DataAttributes.dragging, true)
      endKnobContainerRef.current?.toggleAttribute(RangeSlider.DataAttributes.dragging, false)

      onDragStart?.()
    },
  })

  const setStartKnobContainerRef = useMergedRef(startKnobContainerRef, setStartDragRef)

  const setEndDragRef = useDrag({
    onDragEnd: () => {
      suppressTransitions(endKnobContainerRef.current, false)

      const snapped = breakpoints ? getClosestSteppedValue(endValueRef.current, breakpoints) : endValueRef.current
      endValueRef.current = snapped

      isDraggingEndKnobRef.current = false
      rootRef.current?.toggleAttribute(RangeSlider.DataAttributes.dragging, false)
      startKnobContainerRef.current?.toggleAttribute(RangeSlider.DataAttributes.dragging, false)
      endKnobContainerRef.current?.toggleAttribute(RangeSlider.DataAttributes.dragging, false)

      onChange?.([startValueRef.current, snapped], false)
      onDragEnd?.()
    },
    onDragMove: ({ x, y }) => {
      const newValue = withDraggedEndValue(endValueRef.current, x, y)
      const hasChanged = newValue !== endValueRef.current

      if (hasChanged) {
        endValueRef.current = newValue

        applyRange([startValueRef.current, newValue])
        onChange?.([startValueRef.current, newValue], true)
      }

      isDraggingEndKnobRef.current = true
      rootRef.current?.toggleAttribute(RangeSlider.DataAttributes.dragging, true)
      startKnobContainerRef.current?.toggleAttribute(RangeSlider.DataAttributes.dragging, false)
      endKnobContainerRef.current?.toggleAttribute(RangeSlider.DataAttributes.dragging, true)
    },
    onDragStart: () => {
      suppressTransitions(endKnobContainerRef.current, true)

      isDraggingEndKnobRef.current = true
      rootRef.current?.toggleAttribute(RangeSlider.DataAttributes.dragging, true)
      startKnobContainerRef.current?.toggleAttribute(RangeSlider.DataAttributes.dragging, false)
      endKnobContainerRef.current?.toggleAttribute(RangeSlider.DataAttributes.dragging, true)

      onDragStart?.()
    },
  })

  const setEndKnobContainerRef = useMergedRef(endKnobContainerRef, setEndDragRef)

  const withDraggedStartValue = useCallback((value: number, dx: number, dy: number) => {
    const delta = orientation === 'horizontal' ? dx : dy
    const dMin = getDisplacementByValue(minValue, minValue, maxValue, orientation, bodySize.width, bodySize.height, knobWidth, knobHeight, isClipped)
    const dMax = getDisplacementByValue(endValueRef.current, minValue, maxValue, orientation, bodySize.width, bodySize.height, knobWidth, knobHeight, isClipped)
    const dCurr = getDisplacementByValue(value, minValue, maxValue, orientation, bodySize.width, bodySize.height, knobWidth, knobHeight, isClipped) + delta

    return getValueByDisplacement(clamped(dCurr, dMax, dMin), minValue, maxValue, orientation, bodySize.width, bodySize.height, knobWidth, knobHeight, isClipped)
  }, [bodySize.height, bodySize.width, isClipped, knobHeight, knobWidth, maxValue, minValue, orientation])

  const withDraggedEndValue = useCallback((value: number, dx: number, dy: number) => {
    const delta = orientation === 'horizontal' ? dx : dy
    const dMin = getDisplacementByValue(startValueRef.current, minValue, maxValue, orientation, bodySize.width, bodySize.height, knobWidth, knobHeight, isClipped)
    const dMax = getDisplacementByValue(maxValue, minValue, maxValue, orientation, bodySize.width, bodySize.height, knobWidth, knobHeight, isClipped)
    const dCurr = getDisplacementByValue(value, minValue, maxValue, orientation, bodySize.width, bodySize.height, knobWidth, knobHeight, isClipped) + delta

    return getValueByDisplacement(clamped(dCurr, dMax, dMin), minValue, maxValue, orientation, bodySize.width, bodySize.height, knobWidth, knobHeight, isClipped)
  }, [bodySize.height, bodySize.width, isClipped, knobHeight, knobWidth, maxValue, minValue, orientation])

  const applyRange = useCallback(([start, end]: [number, number]) => {
    const startKnob = startKnobContainerRef.current
    const endKnob = endKnobContainerRef.current
    const trackHighlight = trackHighlightRef.current

    const startPos = getPositionByValue(start, minValue, maxValue)
    const startPerc = `${startPos * 100}%`
    const endPos = getPositionByValue(end, minValue, maxValue)
    const endPerc = `${endPos * 100}%`

    if (orientation === 'horizontal') {
      if (startKnob) startKnob.style.left = isClipped ? `calc(${startPerc} + ${knobWidth * 0.5 - startPos * knobWidth}px)` : startPerc
      if (endKnob) endKnob.style.left = isClipped ? `calc(${endPerc} + ${knobWidth * 0.5 - endPos * knobWidth}px)` : endPerc
      if (trackHighlight) {
        trackHighlight.style.left = startPerc
        trackHighlight.style.width = `${(endPos - startPos) * 100}%`
      }
    } else {
      if (startKnob) startKnob.style.top = isClipped ? `calc(${startPerc} + ${knobHeight * 0.5 - startPos * knobHeight}px)` : startPerc
      if (endKnob) endKnob.style.top = isClipped ? `calc(${endPerc} + ${knobHeight * 0.5 - endPos * knobHeight}px)` : endPerc
      if (trackHighlight) {
        trackHighlight.style.top = startPerc
        trackHighlight.style.height = `${(endPos - startPos) * 100}%`
      }
    }
  }, [isClipped, knobHeight, knobWidth, maxValue, minValue, orientation])

  const suppressTransitions = useCallback((knob: HTMLElement | null, suppressed: boolean) => {
    const value = suppressed ? 'none' : ''

    for (const el of [knob, trackHighlightRef.current]) {
      if (el) el.style.transition = value
    }
  }, [])

  useLayoutEffect(() => {
    if (isDraggingStartKnobRef.current || isDraggingEndKnobRef.current) return

    startValueRef.current = startValue
    endValueRef.current = endValue

    applyRange([startValue, endValue])
  }, [applyRange, endValue, startValue])

  const fixedStyles = getFixedStyles({ knobHeight, knobPadding, knobWidth, orientation })
  const breakpoints = createBreakpoints(minValue, maxValue, steps)

  return (
    <div
      {...props}
      ref={setRootRef}
      aria-orientation={orientation}
      aria-valuemax={maxValue}
      aria-valuemin={minValue}
      {...{ [RangeSlider.DataAttributes.orientation]: orientation }}
      role='slider'
    >
      <div
        key={orientation}
        ref={setBodyRef}
        style={fixedStyles.body}
      >
        <Styled
          style={styles(fixedStyles.track)}
          element={components.track ?? <RangeSlider.Track/>}
        />
        <Styled
          ref={trackHighlightRef}
          style={styles(fixedStyles.trackHighlight)}
          element={components.trackHighlight ?? <RangeSlider.TrackHighlight/>}
        />
        <Styled
          ref={setStartKnobContainerRef}
          style={styles(fixedStyles.knobContainer, {
            pointerEvents: isDeepEqual([startValue, endValue], [minValue, minValue]) ? 'none' : 'auto',
          }, orientation === 'horizontal' ? {
            top: '50%',
          } : {
            left: '50%',
          })}
          disabled={isDeepEqual([startValue, endValue], [minValue, minValue])}
          element={components.knobContainer ?? <RangeSlider.KnobContainer/>}
        >
          <Styled
            style={styles(fixedStyles.knob)}
            element={components.knob ?? <RangeSlider.Knob/>}
          >
            <div style={fixedStyles.knobHitBox}/>
            {components.label && formatLabel && (
              <Styled
                style={styles(fixedStyles.label)}
                element={components.label ?? <RangeSlider.Label/>}
              >
                {formatLabel(startValue, 'start')}
              </Styled>
            )}
          </Styled>
        </Styled>
        <Styled
          ref={setEndKnobContainerRef}
          style={styles(fixedStyles.knobContainer, {
            pointerEvents: isDeepEqual([startValue, endValue], [maxValue, maxValue]) ? 'none' : 'auto',
          }, orientation === 'horizontal' ? {
            top: '50%',
          } : {
            left: '50%',
          })}
          disabled={isDeepEqual([startValue, endValue], [maxValue, maxValue])}
          element={components.knobContainer ?? <RangeSlider.KnobContainer/>}
        >
          <Styled
            style={styles(fixedStyles.knob)}
            element={components.knob ?? <RangeSlider.Knob/>}
          >
            <div style={fixedStyles.knobHitBox}/>
            {components.label && formatLabel && (
              <Styled
                style={styles(fixedStyles.label)}
                element={components.label ?? <RangeSlider.Label/>}
              >
                {formatLabel(endValue, 'end')}
              </Styled>
            )}
          </Styled>
        </Styled>
      </div>
    </div>
  )
}

export namespace RangeSlider {
  /**
   * Names of the data attributes set by {@link RangeSlider}.
   */
  export const DataAttributes = {
    dragging: 'data-dragging',
    orientation: 'data-orientation',
  } as const

  /**
   * Type describing the orientation of {@link RangeSlider}.
   */
  export type Orientation = 'horizontal' | 'vertical'

  /**
   * Type describing the range of values of {@link RangeSlider}.
   */
  export type Range = [number, number]

  /**
   * Type describing the props of {@link RangeSlider}.
   */
  export type Props = {
    /**
     * Reference to the root element.
     */
    ref?: Ref<HTMLDivElement>

    /**
     * Specifies if the knobs are clipped to the track.
     *
     * @default false
     */
    isClipped?: boolean

    /**
     * Height of the knobs in pixels.
     *
     * @default 28
     */
    knobHeight?: number

    /**
     * Invisible padding around the knobs in pixels, helps expand their hit
     * boxes.
     *
     * @default 0
     */
    knobPadding?: number

    /**
     * Width of the knobs in pixels.
     *
     * @default 40
     */
    knobWidth?: number

    /**
     * Maximum value to clamp to.
     */
    max: number

    /**
     * Minimum value to clamp to.
     */
    min: number

    /**
     * Orientation of the slider.
     *
     * @default 'vertical'
     */
    orientation?: Orientation

    /**
     * Range of values.
     *
     * @default [min, max]
     */
    range?: Range

    /**
     * Number of intervals between the minimum and maximum values to snap to
     * when either knob releases. If set to `-1`, the knobs will not snap to any
     * value.
     *
     * @default -1
     */
    steps?: number

    /**
     * A function that formats the labels displayed on the knobs based on the
     * selected values. If not provided, no label will be rendered.
     *
     * @param value The value of the side specified by `side`.
     * @param side Specifies which side the label is for, either the 'start' or
     *             'end' knob.
     *
     * @returns The formatted string.
     */
    formatLabel?: (value: number, side: 'end' | 'start') => string

    /**
     * Handler invoked when the range of values changes due to dragging a knob.
     * While dragging it is invoked repeatedly with `isDragging` set to `true`;
     * when a knob is released it is invoked once more with the stepped range and
     * `isDragging` set to `false`.
     *
     * @param range The current range of values.
     * @param isDragging Specifies if the change is from an in-progress drag.
     */
    onChange?: (range: Range, isDragging: boolean) => void

    /**
     * Handler invoked when dragging a knob ends.
     */
    onDragEnd?: () => void

    /**
     * Handler invoked when dragging a knob begins.
     */
    onDragStart?: () => void
  } & Omit<HTMLAttributes<HTMLDivElement>, 'aria-valuemax' | 'aria-valuemin' | 'onChange' | 'role'>

  /**
   * Component for the track of a {@link RangeSlider}.
   */
  export const Track = ({ ...props }: HTMLAttributes<HTMLDivElement>) => (
    <div {...props}/>
  )

  /**
   * Component for the track highlight of a {@link RangeSlider}.
   */
  export const TrackHighlight = ({ ...props }: HTMLAttributes<HTMLDivElement>) => (
    <div {...props}/>
  )

  /**
   * Component for the knob of a {@link RangeSlider}.
   */
  export const Knob = ({ ...props }: HTMLAttributes<HTMLDivElement>) => (
    <div {...props}/>
  )

  /**
   * Component for the container of the knob of a {@link RangeSlider}.
   */
  export const KnobContainer = ({ ...props }: HTMLAttributes<HTMLButtonElement>) => (
    <button {...props}/>
  )

  /**
   * Component for the label of a {@link RangeSlider}.
   */
  export const Label = ({ ...props }: HTMLAttributes<HTMLDivElement>) => (
    <div {...props}/>
  )
}

// #region Styles

function getFixedStyles({ knobHeight = 0, knobPadding = 0, knobWidth = 0, orientation = 'horizontal' }) {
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
      position: 'relative',
      userSelect: 'none',
    },
    track: {
      display: 'block',
      height: '100%',
      left: '0',
      position: 'absolute',
      top: '0',
      width: '100%',
    },
    trackHighlight: {
      left: '0',
      position: 'absolute',
      top: '0',
      ...orientation === 'horizontal' ? { height: '100%' } : { width: '100%' },
    },
  })
}

// #endregion

// #region Utilities

function getPositionByValue(value: number, min: number, max: number) {
  return (value - min) / (max - min)
}

function getPositionByDisplacement(displacement: number, orientation: RangeSlider.Orientation, bodyWidth: number, bodyHeight: number, knobWidth: number, knobHeight: number, isClipped: boolean) {
  switch (orientation) {
    case 'horizontal': {
      const maxWidth = isClipped ? bodyWidth - knobWidth : bodyWidth
      if (maxWidth <= 0) return 0

      return (displacement - (isClipped ? knobWidth * 0.5 : 0)) / maxWidth
    }
    case 'vertical': {
      const maxHeight = isClipped ? bodyHeight - knobHeight : bodyHeight
      if (maxHeight <= 0) return 0

      return (displacement - (isClipped ? knobHeight * 0.5 : 0)) / maxHeight
    }
    default:
      console.error(`[etudes::RangeSlider] Invalid orientation: ${orientation}`)

      return NaN
  }
}

function getValueByPosition(position: number, min: number, max: number) {
  return position * (max - min) + min
}

function getValueByDisplacement(displacement: number, min: number, max: number, orientation: RangeSlider.Orientation, bodyWidth: number, bodyHeight: number, knobWidth: number, knobHeight: number, isClipped: boolean) {
  const position = getPositionByDisplacement(displacement, orientation, bodyWidth, bodyHeight, knobWidth, knobHeight, isClipped)

  return getValueByPosition(position, min, max)
}

function getDisplacementByPosition(position: number, orientation: RangeSlider.Orientation, bodyWidth: number, bodyHeight: number, knobWidth: number, knobHeight: number, isClipped: boolean) {
  switch (orientation) {
    case 'horizontal': {
      const maxWidth = isClipped ? bodyWidth - knobWidth : bodyWidth

      return position * maxWidth + (isClipped ? knobWidth * 0.5 : 0)
    }
    case 'vertical': {
      const maxHeight = isClipped ? bodyHeight - knobHeight : bodyHeight

      return position * maxHeight + (isClipped ? knobHeight * 0.5 : 0)
    }
    default:
      console.error(`[etudes::RangeSlider] Invalid orientation: ${orientation}`)

      return NaN
  }
}

function getDisplacementByValue(value: number, min: number, max: number, orientation: RangeSlider.Orientation, bodyWidth: number, bodyHeight: number, knobWidth: number, knobHeight: number, isClipped: boolean) {
  const position = getPositionByValue(value, min, max)

  return getDisplacementByPosition(position, orientation, bodyWidth, bodyHeight, knobWidth, knobHeight, isClipped)
}

function getClosestSteppedValue(value: number, breakpoints: number[]) {
  const n = breakpoints.length
  let idx = 0
  let diff = Infinity

  for (let i = 0; i < n; i++) {
    const t = breakpoints[i]
    const d = Math.abs(value - t)

    if (d < diff) {
      diff = d
      idx = i
    }
  }

  return breakpoints[idx]
}

function createBreakpoints(min: number, max: number, steps: number): number[] | undefined {
  if (steps < 0) return undefined

  return [
    min,
    ...[...Array(steps)].map((_, i) => min + (i + 1) * (max - min) / (1 + steps)),
    max,
  ]
}

function clamped(value: number, max: number, min: number): number {
  return Math.max(min, Math.min(max, value))
}

// #endregion

// #region Development

if (process.env.NODE_ENV === 'development') {
  RangeSlider.displayName = 'RangeSlider'
  RangeSlider.Knob.displayName = 'RangeSlider.Knob'
  RangeSlider.Label.displayName = 'RangeSlider.Label'
  RangeSlider.Track.displayName = 'RangeSlider.Track'
  RangeSlider.TrackHighlight.displayName = 'RangeSlider.TrackHighlight'
}

// #endregion
