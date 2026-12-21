import { type HTMLAttributes, type Ref, type SVGAttributes } from 'react'

import { asComponentDict } from '../utils/asComponentDict.js'
import { asStyleDict } from '../utils/asStyleDict.js'
import { styles } from '../utils/styles.js'
import { Styled } from './Styled.js'

/**
 * A circular dial with a knob and a track, both rendered as SVG.
 *
 * ```tsx
 * <Dial>
 *   <Dial.Track/> // SVG `<circle>` for the full track
 *   <Dial.Knob/>  // SVG `<path>` for the arc of the knob
 * </Dial>
 * ```
 *
 * @exports Dial.Knob Component for the knob.
 * @exports Dial.Track Component for the track.
 */
export function Dial({
  ref,
  style,
  angle = 0,
  children,
  knobLength = 30,
  knobThickness = 10,
  radius = 50,
  trackGap = 0,
  trackThickness = 2,
  ...props
}: Dial.Props) {
  const components = asComponentDict(children, {
    knob: Dial.Knob,
    track: Dial.Track,
  })

  const diameter = radius * 2
  const clampedKnobAngle = Math.max(0, Math.min(360, knobLength))
  const fixedStyles = getFixedStyles({ angle, diameter })

  return (
    <div {...props} ref={ref} style={styles(style, fixedStyles.root)}>
      <div style={fixedStyles.trackContainer}>
        <svg style={fixedStyles.svgContainer} height={diameter} viewBox={`0 0 ${diameter} ${diameter}`} width={diameter}>
          <Styled
            cx={radius}
            cy={radius}
            element={components.track ?? <Dial.Track/>}
            fill='none'
            r={radius - trackThickness / 2}
            strokeDasharray={trackGap}
            strokeWidth={trackThickness}
          />
        </svg>
      </div>
      <div style={styles(fixedStyles.knobContainer)}>
        <svg style={fixedStyles.svgContainer} viewBox={`0 0 ${diameter} ${diameter}`} xmlns='http://www.w3.org/2000/svg'>
          <Styled
            d={arcPath(radius, radius, radius - knobThickness / 2 - (trackThickness - knobThickness) / 2, -clampedKnobAngle / 2, clampedKnobAngle / 2)}
            element={components.knob ?? <Dial.Knob/>}
            fill='none'
            strokeWidth={knobThickness}
          />
        </svg>
      </div>
    </div>
  )
}

export namespace Dial {
  /**
   * Type describing the props of {@link Dial}.
   */
  export type Props = {
    /**
     * Reference to the root element.
     */
    ref?: Ref<HTMLDivElement>

    /**
     * Current angle reading of the compass, between 0.0 - 360.0 degrees,
     * inclusive.
     *
     * @default 0
     */
    angle?: number

    /**
     * Gap between each dashed line on the track.
     *
     * @default 0
     */
    trackGap?: number

    /**
     * Length of the knob along the track expressed in degrees, between 0.0 and
     * 360.0 degrees, exclusive. If set to 0 or 360, the knob disappears.
     *
     * @example Suppose the compass were to be used to control a photosphere of
     *          an image that is 1000 x 500, and the window size is 500 x 500,
     *          that would mean the FOV is 500 / 1000 * 360 = 180 degrees.
     *
     * @default 30
     */
    knobLength?: number

    /**
     * Radius of the compass.
     *
     * @default 50
     */
    radius?: number

    /**
     * The thickness of the knob, which is equivalent to the `stroke-width` of
     * the `<path>` element.
     *
     * @default 10
     */
    knobThickness?: number

    /**
     * The thickness of the circular track, which is equivalent to the
     * `stroke-width` of the `<circle>` element.
     *
     * @default 2
     */
    trackThickness?: number
  } & HTMLAttributes<HTMLDivElement>

  /**
   * Component for the track of a {@link Dial}.
   */
  export const Track = ({ ...props }: SVGAttributes<SVGCircleElement>) => (
    <circle {...props}/>
  )

  /**
   * Component for the knob of a {@link Dial}.
   */
  export const Knob = ({ ...props }: SVGAttributes<SVGPathElement>) => (
    <path {...props}/>
  )
}

// #region Styles

function getFixedStyles({ angle = 0, diameter = 0 }) {
  return asStyleDict({
    knobContainer: {
      backgroundPosition: 'center',
      backgroundRepeat: 'no-repeat',
      backgroundSize: '100%',
      height: '100%',
      left: '0',
      position: 'absolute',
      top: '0',
      transform: `rotate(${(angle + 360) % 360}deg)`,
      transformOrigin: 'center',
      width: '100%',
    },
    root: {
      height: `${diameter}px`,
      width: `${diameter}px`,
    },
    svgContainer: {
      overflow: 'visible',
      position: 'absolute',
      right: '0',
      top: '0',
    },
    trackContainer: {
      height: '100%',
      left: '0',
      position: 'absolute',
      top: '0',
      transformOrigin: 'center',
      width: '100%',
    },
  })
}

// #endregion

// #region Utilities

function polarToCartesian(centerX: number, centerY: number, radius: number, angleInDegrees: number) {
  const angleInRadians = (angleInDegrees - 90) * Math.PI / 180.0

  return {
    x: centerX + radius * Math.cos(angleInRadians),
    y: centerY + radius * Math.sin(angleInRadians),
  }
}

function arcPath(x: number, y: number, radius: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(x, y, radius, endAngle)
  const end = polarToCartesian(x, y, radius, startAngle)
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1'
  const d = [
    'M',
    start.x,
    start.y,
    'A',
    radius,
    radius,
    0,
    largeArcFlag,
    0,
    end.x,
    end.y,
  ]

  return d.join(' ')
}

// #endregion

// #region Development

if (process.env.NODE_ENV === 'development') {
  Dial.displayName = 'Dial'
  Dial.Track.displayName = 'Dial.Track'
  Dial.Knob.displayName = 'Dial.Knob'
}

// #endregion
