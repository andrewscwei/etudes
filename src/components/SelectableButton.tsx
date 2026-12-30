import { type ButtonHTMLAttributes, type Ref } from 'react'

/**
 * A button component that can be selected or deselected.
 *
 * @exports SelectableButton.DataAttributes Names of the data attributes.
 */
export function SelectableButton({
  ref,
  children,
  label,
  isDeselectable = false,
  isDisabled = false,
  isSelected = false,
  onDeselect,
  onSelect,
  onToggle,
  ...props
}: SelectableButton.Props) {
  const handleClick = () => {
    if (isDisabled) return

    if (isSelected) {
      if (!isDeselectable) return
      onToggle?.(isSelected)
      onDeselect?.()
    } else {
      onToggle?.(isSelected)
      onSelect?.()
    }
  }

  return (
    <button
      {...props}
      {...isDisabled ? { 'aria-disabled': true } : {}}
      {...{
        [SelectableButton.DataAttributes.active]: isSelected ? '' : undefined,
        [SelectableButton.DataAttributes.disabled]: isDisabled || (isSelected && !isDeselectable) ? '' : undefined,
      }}
      ref={ref}
      aria-label={label}
      aria-selected={isSelected}
      disabled={isDisabled || (isSelected && !isDeselectable)}
      onClick={handleClick}
    >
      {children ?? label}
    </button>
  )
}

export namespace SelectableButton {
  /**
   * Names of the data attributes set by {@link SelectableButton}.
   */
  export const DataAttributes = {
    active: 'data-active',
    disabled: 'data-disabled',
  } as const

  /**
   * Type describing the props of {@link SelectableButton}.
   */
  export type Props = {
    /**
     * Specifies if the button can be deselected.
     *
     * @default false
     */
    isDeselectable?: boolean

    /**
     * Specifies if the button is disabled.
     *
     * @default false
     */
    isDisabled?: boolean

    /**
     * Specifies if the button is selected.
     *
     * @default false
     */
    isSelected?: boolean

    /**
     * The label of the button.
     */
    label?: string

    /**
     * Reference to the root element.
     */
    ref?: Ref<HTMLButtonElement>

    /**
     * Handler invoked when the button is deselected.
     */
    onDeselect?: () => void

    /**
     * Handler invoked when the button is selected.
     */
    onSelect?: () => void

    /**
     * Handler invoked when the button's selected state is toggled.
     *
     * @param isSelected The new selected state of the button.
     */
    onToggle?: (isSelected: boolean) => void
  } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-disabled' | 'aria-label' | 'aria-selected' | 'disabled' | 'onClick' | 'onSelect' | 'onToggle'>
}

// #region Development

if (process.env.NODE_ENV === 'development') {
  SelectableButton.displayName = 'SelectableButton'
}

// #endregion
