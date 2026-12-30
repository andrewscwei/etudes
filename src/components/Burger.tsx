import { type HTMLAttributes, type Ref } from 'react'

import { Repeat } from '../control/Repeat.js'
import { asComponentDict } from '../utils/asComponentDict.js'
import { asStyleDict } from '../utils/asStyleDict.js'
import { styles } from '../utils/styles.js'
import { Styled } from './Styled.js'

/**
 * A burger icon of two or three bars that transforms into an "X" when active.
 *
 * ```tsx
 * <Burger>
 *   <Burger.Bar/> // Bar template, rendered once per bar (twice if `isSplit`)
 * </Burger>
 * ```
 *
 * @exports Burger.DataAttributes Names of the data attributes.
 * @exports Burger.Bar Component for each bar in the burger.
 */
export function Burger({
  ref,
  children,
  numberOfBars = 3,
  isActive = false,
  isSplit = false,
  isTailHidden = false,
  ...props
}: Burger.Props) {
  const components = asComponentDict(children, {
    bar: Burger.Bar,
  })

  const dataAttributes = {
    [Burger.DataAttributes.active]: isActive ? '' : undefined,
  }

  const fixedStyles = getFixedStyles({ isActive, isSplit, isTailHidden })

  return (
    <div
      {...props}
      {...dataAttributes}
      ref={ref}
    >
      <Repeat count={isSplit ? 2 : 1}>
        {j => (
          <div style={styles(fixedStyles.section, (fixedStyles as any)[`section${j}`])} aria-hidden={true}>
            <Repeat count={numberOfBars}>
              {i => (
                <Styled
                  {...dataAttributes}
                  style={(() => {
                    switch (numberOfBars) {
                      case 2:
                        return styles(fixedStyles.bar, (fixedStyles as any)[`bar${j}${i === 0 ? 0 : 2}`])
                      case 3:
                      default:
                        return styles(fixedStyles.bar, (fixedStyles as any)[`bar${j}${i}`])
                    }
                  })()}
                  aria-hidden={true}
                  element={components.bar ?? <Burger.Bar/>}
                />
              )}
            </Repeat>
          </div>
        )}
      </Repeat>
    </div>
  )
}

export namespace Burger {
  /**
   * Names of the data attributes set by {@link Burger}.
   */
  export const DataAttributes = {
    active: 'data-active',
  } as const

  /**
   * Type describing the props of {@link Burger}.
   */
  export type Props = {
    /**
     * Reference to the root element.
     */
    ref?: Ref<HTMLDivElement>

    /**
     * Specifies if the burger is in its activated state.
     *
     * @default false
     */
    isActive?: boolean

    /**
     * Specifies if the bars are horizontally split to allow for an alternate
     * transition.
     *
     * @default false
     */
    isSplit?: boolean

    /**
     * Specifies if the tail of the bottom bar is hidden.
     *
     * @default false
     */
    isTailHidden?: boolean

    /**
     * Specifies the number of bars to display.
     *
     * @default 3
     */
    numberOfBars?: 2 | 3
  } & HTMLAttributes<HTMLDivElement>

  /**
   * Component for each bar in a {@link Burger}.
   */
  export const Bar = ({ ...props }: HTMLAttributes<HTMLSpanElement>) => (
    <span {...props}/>
  )
}

// #region Styles

function getFixedStyles({ isActive = false, isSplit = false, isTailHidden = false }) {
  return asStyleDict({
    bar: {
      margin: '0',
      padding: '0',
      position: 'absolute',
      width: '100%',
    },
    bar00: {
      left: '0',
      top: isActive ? '50%' : '0',
      transform: isActive ? 'translate(0, -50%) rotate(45deg)' : 'translate(0, 0) rotate(0deg)',
      transformOrigin: isSplit ? 'right center' : 'center',
    },
    bar01: {
      left: '0',
      top: '50%',
      transform: isActive ? 'translate(0, -50%) scale(0)' : 'translate(0, -50%) scale(1)',
      transformOrigin: isSplit ? 'right center' : 'center',
    },
    bar02: {
      left: '0',
      top: isActive ? '50%' : '100%',
      transform: isActive ? 'translate(0, -50%) rotate(-45deg)' : 'translate(0, -100%) rotate(0deg)',
      transformOrigin: isSplit ? 'right center' : 'center',
      width: isActive || isSplit ? '100%' : `${isTailHidden ? '50%' : '100%'}`,
    },
    bar10: {
      left: '0',
      top: isActive ? '50%' : '0',
      transform: isActive ? 'translate(0, -50%) rotate(-45deg)' : 'translate(0, 0) rotate(0deg)',
      transformOrigin: 'left center',
    },
    bar11: {
      left: '0',
      top: '50%',
      transform: isActive ? 'translate(0, -50%) scale(0)' : 'translate(0, -50%) scale(1)',
      transformOrigin: 'left center',
    },
    bar12: {
      left: '0',
      top: isActive ? '50%' : '100%',
      transform: isActive ? 'translate(0, -50%) rotate(45deg)' : 'translate(0, -100%) rotate(0deg)',
      transformOrigin: 'left center',
      width: isTailHidden && !isActive ? '0' : '100%',
    },
    section: {
      height: '100%',
      position: 'absolute',
      width: isSplit ? '50%' : '100%',
    },
    section0: {
      left: '0',
      top: '0',
    },
    section1: {
      right: '0',
      top: '0',
    },
  })
}

// #endregion

// #region Development

if (process.env.NODE_ENV === 'development') {
  Burger.displayName = 'Burger'
  Burger.Bar.displayName = 'Burger.Bar'
}

// #endregion
