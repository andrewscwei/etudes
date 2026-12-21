import clsx from 'clsx'
import { type AnchorHTMLAttributes, type ButtonHTMLAttributes, type Ref } from 'react'

/**
 * A button component that can be used as a {@link Link}, {@link NavLink},
 * {@link HTMLAnchorElement}, or {@link HTMLButtonElement} depending on the
 * structure of its props.
 */
export function Button(props: Button.Props) {
  switch (true) {
    case isAnchor(props): {
      const { className, ref, action, children, label, opensInNewTab, title, isDisabled, ...uniqProps } = props

      return (
        <a
          {...uniqProps}
          {...isDisabled ? { 'aria-disabled': true } : {}}
          className={clsx(className, { disabled: isDisabled })}
          ref={ref as Ref<HTMLAnchorElement>}
          aria-label={label ?? title}
          href={action}
          rel={opensInNewTab ? 'noopener,noreferrer' : undefined}
          target={opensInNewTab ? '_blank' : undefined}
          title={title}
        >
          {children ?? label}
        </a>
      )
    }
    case isButton(props): {
      const { className, ref, action, children, label, title, type = 'button', isDisabled, ...uniqProps } = props

      return (
        <button
          {...uniqProps}
          {...isDisabled ? { 'aria-disabled': true } : {}}
          className={className}
          ref={ref as Ref<HTMLButtonElement>}
          aria-label={label ?? title}
          disabled={isDisabled}
          title={title}
          type={type}
          onClick={action}
        >
          {children ?? label}
        </button>
      )
    }
    default:
      console.error('[etudes::Button] Unknown button type')

      return undefined
  }
}

export namespace Button {
  /**
   * Type describing the props of {@link Button} when rendered as a `<button>`.
   * The inherited `type` defaults to `'button'`.
   */
  export type ButtonVariantProps = {
    label?: string

    /**
     * Specifies if the button is disabled.
     *
     * @default false
     */
    isDisabled?: boolean

    action?: () => void
  } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-disabled' | 'aria-label' | 'disabled' | 'onClick' | 'rel'>

  /**
   * Type describing the props of {@link Button} when rendered as an `<a>`.
   */
  export type AnchorVariantProps = {
    action: string
    label?: string

    /**
     * Specifies if the link opens in a new tab.
     *
     * @default false
     */
    opensInNewTab?: boolean

    /**
     * Specifies if the button is disabled.
     *
     * @default false
     */
    isDisabled?: boolean
  } & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'aria-disabled' | 'aria-label' | 'href' | 'onClick' | 'rel' | 'target' | 'type'>

  /**
   * Type describing the props of {@link Button}.
   */
  export type Props = { ref?: Ref<HTMLAnchorElement | HTMLButtonElement> } & (AnchorVariantProps | ButtonVariantProps)
}

// #region Utilities

function isAnchor(props: Button.Props): props is Button.AnchorVariantProps {
  if (typeof props.action === 'string') return true

  return false
}

function isButton(props: Button.Props): props is Button.ButtonVariantProps {
  if (typeof props.action === 'function') return true
  if (!isAnchor(props) && typeof props.type === 'string') return true

  return false
}

// #endregion

// #region Development

if (process.env.NODE_ENV === 'development') {
  Button.displayName = 'Button'
}

// #endregion
