import { Fragment, type ReactNode } from 'react'

/**
 * Component for rendering a list of items.
 */
export function Each<T>({
  children,
  in: array,
  render,
}: Readonly<Each.Props<T>>) {
  if (array === undefined || array === null) return <></>
  if (!(array instanceof Array)) throw TypeError(`Provided list <${array}> is not an array`)

  return (
    <>
      {array.map((v, i) => (
        <Fragment key={`item-${i}`}>
          {render?.(v, i) ?? (typeof children === 'function' ? children(v, i) : children)}
        </Fragment>
      ))}
    </>
  )
}

export namespace Each {
  /**
   * Type describing the properties of {@link Each}.
   */
  export type Props<T> = {
    /**
     * The children to repeat. This is omitted if `render` is provided.
     */
    children?: ((value: T, index: number) => ReactNode) | ReactNode

    /**
     * The array of items to iterate over.
     */
    in?: T[]

    /**
     * Function that overrides the default rendering of the children, invoked on
     * each item in the array.
     */
    render?: (value: T, index: number) => ReactNode
  }
}

// #region Development

if (process.env.NODE_ENV === 'development') {
  Each.displayName = 'Each'
}

// #endregion
