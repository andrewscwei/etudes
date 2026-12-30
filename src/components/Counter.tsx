import { type HTMLAttributes, type Ref, useEffect, useState } from 'react'

import { asComponentDict } from '../utils/asComponentDict.js'
import { asStyleDict } from '../utils/asStyleDict.js'
import { styles } from '../utils/styles.js'
import { Styled } from './Styled.js'
import { TextField as _TextField } from './TextField.js'

/**
 * A component that allows the user to increment or decrement a quantity using
 * buttons or by typing in a text field.
 *
 * ```tsx
 * <Counter>
 *   <Counter.SubtractButton/> // Rendered before the text field
 *   <Counter.TextField/>
 *   <Counter.AddButton/>      // Rendered after the text field
 * </Counter>
 * ```
 *
 * @exports Counter.DataAttributes Names of the data attributes.
 * @exports Counter.AddButton Component for the add button.
 * @exports Counter.SubtractButton Component for the subtract button.
 * @exports Counter.TextField Component for the text field.
 */
export function Counter({
  ref,
  style,
  allowsInput = true,
  children,
  max = NaN,
  min = NaN,
  quantity = 0,
  onChange,
  ...props
}: Counter.Props) {
  const components = asComponentDict(children, {
    addButton: Counter.AddButton,
    subscribeButton: Counter.SubtractButton,
    textField: Counter.TextField,
  })

  const [draft, setDraft] = useState<string>()

  const handleSubtract = () => {
    onChange?.(clamp(quantity - 1, min, max))
  }

  const handleAdd = () => {
    onChange?.(clamp(quantity + 1, min, max))
  }

  const handleInputProgress = (val: string) => {
    setDraft(val)
  }

  const handleInputComplete = (val: string) => {
    const newQuantity = parseQuantity(val, min, max, quantity)

    setDraft(undefined)

    if (newQuantity !== quantity) {
      onChange?.(newQuantity)
    }
  }

  useEffect(() => {
    const clamped = clamp(quantity, min, max)
    if (clamped === quantity) return

    onChange?.(clamped)
  }, [max, min, onChange, quantity])

  const isAddingDisabled = !isNaN(max) && quantity + 1 > max
  const isSubtractingDisabled = !isNaN(min) && quantity - 1 < min

  return (
    <div {...props} ref={ref} style={styles(style, FIXED_STYLES.root)}>
      <Styled
        {...{ [Counter.DataAttributes.disabled]: isSubtractingDisabled ? '' : undefined }}
        style={styles(FIXED_STYLES.subtract)}
        element={components.subscribeButton ?? <Counter.SubtractButton/>}
        onClick={() => handleSubtract()}
      />
      <Styled
        style={styles(FIXED_STYLES.textField)}
        element={components.textField ?? <Counter.TextField/>}
        value={draft ?? formatQuantity(clamp(quantity, min, max))}
        isDisabled={!allowsInput}
        onChange={handleInputProgress}
        onUnfocus={handleInputComplete}
      />
      <Styled
        {...{ [Counter.DataAttributes.disabled]: isAddingDisabled ? '' : undefined }}
        style={styles(FIXED_STYLES.add)}
        element={components.addButton ?? <Counter.AddButton/>}
        onClick={() => handleAdd()}
      />
    </div>
  )
}

export namespace Counter {
  /**
   * Names of the data attributes set by {@link Counter}.
   */
  export const DataAttributes = {
    disabled: 'data-disabled',
  } as const

  /**
   * Type describing the props of {@link Counter}.
   */
  export type Props = {
    /**
     * Reference to the root element.
     */
    ref?: Ref<HTMLDivElement>

    /**
     * The minimum quantity that can be set.
     *
     * @default NaN
     */
    min?: number

    /**
     * The maximum quantity that can be set.
     *
     * @default NaN
     */
    max?: number

    /**
     * The quantity.
     *
     * @default 0
     */
    quantity?: number

    /**
     * Specifies if the quantity can be modified via user text input.
     *
     * @default true
     */
    allowsInput?: boolean

    /**
     * Handler invoked when the quantity changes.
     *
     * @param quantity The new quantity.
     */
    onChange?: (quantity: number) => void
  } & Omit<HTMLAttributes<HTMLElement>, 'onChange'>

  /**
   * Component for the text field in a {@link Counter}.
   */
  export const TextField = ({ ...props }: _TextField.Props) => (
    <_TextField {...props}/>
  )

  /**
   * Component for the add button in a {@link Counter}.
   */
  export const AddButton = ({ children, ...props }: HTMLAttributes<HTMLButtonElement>) => (
    <button {...props}>
      {children}
    </button>
  )

  /**
   * Component for the subtract button in a {@link Counter}.
   */
  export const SubtractButton = ({ children, ...props }: HTMLAttributes<HTMLButtonElement>) => (
    <button {...props}>
      {children}
    </button>
  )
}

// #region Styles

const FIXED_STYLES = asStyleDict({
  add: {
    flex: '0 0 auto',
  },
  root: {
    alignItems: 'stretch',
    display: 'flex',
    flexDirection: 'row',
    justifyContent: 'stretch',
  },
  subtract: {
    flex: '0 0 auto',
  },
  textField: {
    width: '100%',
  },
})

// #endregion

// #region Utilities

function clamp(quantity: number, min: number, max: number) {
  let out = quantity

  if (!isNaN(min)) out = Math.max(min, out)
  if (!isNaN(max)) out = Math.min(max, out)

  return out
}

function parseQuantity(text: string, min: number, max: number, fallback: number) {
  const out = parseInt(text, 10)
  if (out.toString() !== text.replace(/^0+/, '')) return fallback

  return clamp(out, min, max)
}

function formatQuantity(quantity: number) {
  return quantity.toLocaleString()
}

// #endregion

// #region Development

if (process.env.NODE_ENV === 'development') {
  Counter.displayName = 'Counter'
  Counter.AddButton.displayName = 'Counter.AddButton'
  Counter.SubtractButton.displayName = 'Counter.SubtractButton'
  Counter.TextField.displayName = 'Counter.TextField'
}

// #endregion
