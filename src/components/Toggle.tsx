import clsx from 'clsx'
import { type HTMLAttributes, type Ref } from 'react'
import { Size } from 'spase'

import { useSize } from '../hooks/useSize.js'
import { asClassNameDict } from '../utils/asClassNameDict.js'
import { asComponentDict } from '../utils/asComponentDict.js'
import { asStyleDict } from '../utils/asStyleDict.js'
import { styles } from '../utils/styles.js'
import { Styled } from './Styled.js'

/**
 * A toggle switch component that allows users to switch between on or off.
 *
 * ```tsx
 * <Toggle>
 *   <Toggle.Track/> // Track of the switch
 *   <Toggle.Knob/>  // Knob, rendered inside the track
 * </Toggle>
 * ```
 *
 * @exports Toggle.Knob Component for the knob.
 * @exports Toggle.Track Component for the track.
 */
export function Toggle({
  className,
  ref,
  style,
  children,
  orientation = 'horizontal',
  isInverted = false,
  isOn = false,
  onChange,
  ...props
}: Toggle.Props) {
  const components = asComponentDict(children, {
    knob: Toggle.Knob,
    track: Toggle.Track,
  })

  const { ref: setSizeRef, size: knobSize } = useSize<HTMLSpanElement>()

  const fixedClassNames = getFixedClassNames({ isOn })
  const fixedStyles = getFixedStyles({ knobSize, orientation, isInverted, isOn })

  return (
    <label
      {...props}
      className={clsx(className, fixedClassNames.root)}
      ref={ref}
      style={styles(style, fixedStyles.root)}
    >
      <input
        style={fixedStyles.input}
        checked={isOn}
        type='checkbox'
        onChange={event => onChange?.(event.target.checked)}
      />
      <Styled
        className={fixedClassNames.track}
        style={fixedStyles.track}
        element={components.track ?? <Toggle.Track/>}
      >
        <div
          style={{
            height: '100%',
            position: 'relative',
            width: '100%',
          }}
        >
          <Styled
            className={fixedClassNames.knob}
            ref={setSizeRef}
            style={fixedStyles.knob}
            element={components.knob ?? <Toggle.Knob/>}
          />
        </div>
      </Styled>
    </label>
  )
}

export namespace Toggle {
  /**
   * Type describing the props of {@link Toggle}.
   */
  export type Props = {
    /**
     * Reference to the root element.
     */
    ref?: Ref<HTMLLabelElement>

    /**
     * Specifies if the toggle is inverted.
     *
     * @default false
     */
    isInverted?: boolean

    /**
     * Specifies if the toggle is on or off.
     *
     * @default false
     */
    isOn?: boolean

    /**
     * The orientation of the toggle.
     *
     * @default 'horizontal'
     */
    orientation?: 'horizontal' | 'vertical'

    /**
     * Handler invoked when the state of the toggle changes.
     *
     * @param isOn - The new state of the toggle.
     */
    onChange?: (isOn: boolean) => void
  } & Omit<HTMLAttributes<HTMLLabelElement>, 'onChange' | 'onClick'>

  /**
   * Component for the track of a {@link Toggle}.
   */
  export const Track = ({ children, ...props }: HTMLAttributes<HTMLSpanElement>) => (
    <div {...props}>{children}</div>
  )

  /**
   * Component for the knob of a {@link Toggle}.
   */
  export const Knob = ({ children, ...props }: HTMLAttributes<HTMLSpanElement>) => (
    <div {...props}>{children}</div>
  )
}

// #region Styles

function getFixedClassNames({ isOn = false }) {
  return asClassNameDict({
    knob: clsx({ active: isOn }),
    root: clsx({ active: isOn }),
    track: clsx({ active: isOn }),
  })
}

function getFixedStyles({ knobSize = Size.zero, orientation = 'horizontal', isInverted = false, isOn = false }) {
  return asStyleDict({
    input: {
      height: 0,
      left: 0,
      opacity: 0,
      position: 'absolute',
      top: 0,
      width: 0,
    },
    knob: {
      position: 'absolute',
      ...orientation === 'horizontal' ? {
        ...knobSize.height > 0 ? {
          top: `calc((100% - ${knobSize.height}px) / 2)`,
        } : {
          visibility: 'hidden',
        },
        ...knobSize.width > 0 ? {
          ...isInverted ? {
            left: isOn ? '0' : `calc(100% - ${knobSize.width}px)`,
          } : {
            left: isOn ? `calc(100% - ${knobSize.width}px)` : '0',
          },
        } : {
          visibility: 'hidden',
        },
      } : {
        ...knobSize.width > 0 ? {
          left: `calc((100% - ${knobSize.width}px) / 2)`,
        } : {
          visibility: 'hidden',
        },
        ...knobSize.height > 0 ? {
          ...isInverted ? {
            top: isOn ? '0' : `calc(100% - ${knobSize.height}px)`,
          } : {
            top: isOn ? `calc(100% - ${knobSize.height}px)` : '0',
          },
        } : {
          visibility: 'hidden',
        },
      },
    },
    root: {
      alignItems: 'center',
      display: 'flex',
      justifyContent: 'start',
      position: 'relative',
      ...orientation === 'horizontal' ? {
        flexDirection: 'row',
      } : {
        flexDirection: 'column',
      },
    },
    track: {
      position: 'relative',
    },
  })
}

// #endregion

// #region Development

if (process.env.NODE_ENV === 'development') {
  Toggle.displayName = 'Toggle'
  Toggle.Knob.displayName = 'Toggle.Knob'
  Toggle.Track.displayName = 'Toggle.Track'
}

// #endregion
