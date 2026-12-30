import { type ButtonHTMLAttributes, type Ref, useCallback } from 'react'

import { Button } from './Button.js'

/**
 * A button component that cycles through a list of options when clicked.
 *
 * @exports OptionButton.DataAttributes Names of the data attributes.
 */
export function OptionButton({
  ref,
  index = 0,
  options,
  isDisabled = false,
  onChange,
  ...props
}: OptionButton.Props) {
  const maxIndex = options.length - 1

  const action = useCallback(() => {
    if (isDisabled) return

    const nextIndex = index < maxIndex ? index + 1 : 0
    const nextOption = options[nextIndex]
    const nextValue = typeof nextOption === 'string' ? nextOption : nextOption?.value

    onChange?.(nextValue, nextIndex)
  }, [index, isDisabled, maxIndex, onChange, options])

  const option = options[index]
  const label = typeof option === 'string' ? option : option?.label

  return (
    <Button
      {...props}
      ref={ref}
      action={action}
      label={label}
      isDisabled={isDisabled}
    />
  )
}

export namespace OptionButton {
  /**
   * Names of the data attributes set by {@link OptionButton}.
   */
  export const DataAttributes = {
    disabled: Button.DataAttributes.disabled,
  } as const

  /**
   * Type describing the props of {@link OptionButton}.
   */
  export type Props = {
    /**
     * The current index of the option.
     *
     * @default 0
     */
    index?: number

    /**
     * Specifies if the button is disabled.
     *
     * @default false
     */
    isDisabled?: boolean

    /**
     * The list of options to cycle through.
     */
    options: { label: string; value: string }[] | string[]

    /**
     * Reference to the root element.
     */
    ref?: Ref<HTMLButtonElement>

    /**
     * Handler invoked when the button is clicked.
     *
     * @param value The value of the next option.
     * @param index The index of the next option.
     */
    onChange?: (value: string, index: number) => void
  } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-disabled' | 'aria-label' | 'disabled' | 'onChange'>
}

// #region Development

if (process.env.NODE_ENV === 'development') {
  OptionButton.displayName = 'OptionButton'
}

// #endregion
