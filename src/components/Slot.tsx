import { Children, type HTMLAttributes, isValidElement, type Ref } from 'react'

import { useMergedRef } from '../hooks/useMergedRef.js'
import { cloneStyledElement } from '../utils/cloneStyledElement.js'

/**
 * Merges its props into its single child. Empty children (`null`, `undefined`
 * and booleans) are ignored. If there are multiple children, only the first one
 * is rendered and the rest are discarded.
 *
 *   - `className` and `style` are merged.
 *   - `ref` and event handlers of both the child and the slot are preserved.
 *   - Any other overlapping prop of the child is overwritten.
 */
export function Slot({
  ref,
  children,
  ...props
}: Slot.Props) {
  const [child, ...discardedChildren] = Children.toArray(children)
  const element = isValidElement<Slot.Props>(child) ? child : undefined
  const mergedRef = useMergedRef(element?.props.ref, ref)

  if (discardedChildren.length > 0) {
    console.error(`[etudes::Slot] Only one child is expected, but found ${discardedChildren.length + 1}. Only the first child is rendered while the rest are discarded.`)
  }

  if (!element) return child

  return cloneStyledElement(element, {
    ...mergeHandlers(element.props as Record<string, unknown>, props),
    ref: mergedRef,
  })
}

export namespace Slot {
  /**
   * Type describing the properties of {@link Slot}.
   */
  export type Props = { ref?: Ref<HTMLElement> } & HTMLAttributes<HTMLElement>
}

// #region Utilities

function mergeHandlers(childProps: Record<string, unknown>, slotProps: Record<string, unknown>): Record<string, unknown> {
  const mergedProps = { ...slotProps }

  for (const [key, slotHandler] of Object.entries(slotProps)) {
    if (!/^on[A-Z]/.test(key)) continue

    const childHandler = childProps[key]
    if (typeof childHandler !== 'function') continue

    mergedProps[key] = typeof slotHandler === 'function'
      ? (...args: unknown[]) => {
        childHandler(...args)
        slotHandler(...args)
      }
      : childHandler
  }

  return mergedProps
}

// #endregion

// #region Development

if (process.env.NODE_ENV === 'development') {
  Slot.displayName = 'Slot'
}

// #endregion
