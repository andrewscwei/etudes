import { Children, type HTMLAttributes, isValidElement, type Ref } from 'react'

import { cloneStyledElement } from '../utils/cloneStyledElement.js'

/**
 * Merges its props (including `ref`) into its single child. If there are
 * multiple children, only the first one is rendered and the rest are
 * discarded.
 */
export function Slot({
  ref,
  children,
  ...props
}: Slot.Props) {
  if (Array.isArray(children)) {
    console.error(`[etudes::Slot] Only one child is expected, but found ${children.length}. Only the first child is rendered while the rest are discarded.`)
  }

  return Children.map(children, (child, idx) => {
    if (idx > 0) {
      return undefined
    } else if (isValidElement(child)) {
      return cloneStyledElement(child, { ...props, ref } as any)
    } else {
      return child
    }
  })
}

export namespace Slot {
  /**
   * Type describing the properties of {@link Slot}.
   */
  export type Props = { ref?: Ref<HTMLElement> } & HTMLAttributes<HTMLElement>
}

// #region Development

if (process.env.NODE_ENV === 'development') {
  Slot.displayName = 'Slot'
}

// #endregion
