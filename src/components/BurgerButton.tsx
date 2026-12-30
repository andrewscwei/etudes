import { type ButtonHTMLAttributes, type Ref } from 'react'

import { asStyleDict } from '../utils/asStyleDict.js'
import { styles } from '../utils/styles.js'
import { Burger } from './Burger.js'

/**
 * A button containing a {@link Burger}, which toggles its active state and
 * transforms into an "X" when active.
 *
 * ```tsx
 * <BurgerButton>
 *   <BurgerButton.Bar/> // Bar template, once per bar (twice if `isSplit`)
 * </BurgerButton>
 * ```
 *
 * @exports BurgerButton.DataAttributes Names of the data attributes.
 * @exports BurgerButton.Bar Component for each bar in the burger button.
 */
export function BurgerButton({
  ref,
  style,
  children,
  numberOfBars = 3,
  isActive = false,
  isSplit = false,
  isTailHidden = false,
  onActivate,
  onDeactivate,
  onToggle,
  ...props
}: BurgerButton.Props) {
  const handleClick = () => {
    const newIsActive = !isActive

    onToggle?.(newIsActive)

    if (newIsActive) {
      onActivate?.()
    } else {
      onDeactivate?.()
    }
  }

  return (
    <button
      {...props}
      {...{ [BurgerButton.DataAttributes.active]: isActive ? '' : undefined }}
      ref={ref}
      style={styles(style, FIXED_STYLES.root)}
      aria-expanded={isActive}
      onClick={handleClick}
    >
      <Burger
        numberOfBars={numberOfBars}
        isActive={isActive}
        isSplit={isSplit}
        isTailHidden={isTailHidden}
      >
        {children}
      </Burger>
    </button>
  )
}

export namespace BurgerButton {
  /**
   * Names of the data attributes set by {@link BurgerButton}.
   */
  export const DataAttributes = {
    active: Burger.DataAttributes.active,
  } as const

  /**
   * Type describing the props of {@link BurgerButton}.
   */
  export type Props = {
    /**
     * Reference to the root element.
     */
    ref?: Ref<HTMLButtonElement>

    /**
     * Handler invoked when the button is activated.
     */
    onActivate?: () => void

    /**
     * Handler invoked when the button is deactivated.
     */
    onDeactivate?: () => void

    /**
     * Handler invoked when the button's active state is toggled.
     *
     * @param isActive The new active state of the button.
     */
    onToggle?: (isActive: boolean) => void
  } & Omit<Burger.Props & ButtonHTMLAttributes<HTMLButtonElement>, 'onToggle'>

  /**
   * Component for each bar in a {@link BurgerButton}.
   */
  export const Bar = Burger.Bar
}

// #region Styles

const FIXED_STYLES = asStyleDict({
  root: {
    background: 'transparent',
    border: 'none',
    display: 'block',
    outline: 'none',
  },
})

// #endregion

// #region Development

if (process.env.NODE_ENV === 'development') {
  BurgerButton.displayName = 'BurgerButton'
  BurgerButton.Bar.displayName = 'BurgerButton.Bar'
}

// #endregion
