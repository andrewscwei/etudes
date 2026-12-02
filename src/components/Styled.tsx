import { type ComponentProps, type ElementType, type ReactElement, type ReactNode } from 'react'

import { cloneStyledElement } from '../utils/cloneStyledElement.js'

export function Styled<T extends ElementType>({
  children,
  element,
  ...props
}: Styled.Props<T>) {
  return cloneStyledElement(
    element,
    props as any,
    ...children ? (Array.isArray(children) ? children : [children]) : [],
  )
}

export namespace Styled {
  export type Props<T extends ElementType> = {
    children?: ReactNode | ReactNode[]
    element: ReactElement<ComponentProps<T>, T>
  } & ComponentProps<T>
}

// #region Development

if (process.env.NODE_ENV === 'development') {
  Styled.displayName = 'Styled'
}

// #endregion
