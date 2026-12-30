import isDeepEqual from 'fast-deep-equal/react.js'
import { Children, createContext, type HTMLAttributes, type ReactNode, type Ref, use, useEffect } from 'react'

import { asComponentDict } from '../utils/asComponentDict.js'
import { asStyleDict } from '../utils/asStyleDict.js'
import { styles } from '../utils/styles.js'
import { Styled } from './Styled.js'

/**
 * A collection of selectable items, laid out as a list or grid in horizontal or
 * vertical orientation.
 *   - Items are the children of {@link Collection.Content}
 *   - Each item is wrapped in a {@link Collection.Item}
 *
 * ```tsx
 * <Collection>
 *   <Collection.Content>{...items}</Collection.Content>
 *   <Collection.Item/> // Wrapper template, rendered once per item
 * </Collection>
 * ```
 *
 * @exports Collection.DataAttributes Names of the data attributes.
 * @exports Collection.Content Component holding all items.
 * @exports Collection.Item Component wrapping each item.
 * @exports Collection.useItem Hook for reading the current item's index and
 *                             selection state from within an item's subtree.
 */
export function Collection({
  ref,
  style,
  children,
  itemLength,
  itemPadding = 0,
  layout = 'list',
  numSegments = 1,
  orientation = 'vertical',
  selection,
  selectionMode = 'none',
  isSelectionTogglable = false,
  onActivateAt,
  onSelectionChange,
  ...props
}: Collection.Props) {
  const components = asComponentDict(children, {
    content: Collection.Content,
    item: Collection.Item,
  })

  const items = Children.toArray(components.content?.props.children)
  const itemCount = items.length
  const unnormalizedSelection = sanitizeSelection(selection ?? [], itemCount)
  const normalizedSelection = normalizeSelection(unnormalizedSelection, selectionMode)

  const isSelectedAt = (idx: number) => {
    return normalizedSelection.indexOf(idx) >= 0
  }

  const toggleAt = (idx: number) => {
    if (isSelectedAt(idx)) {
      deselectAt(idx)
    } else {
      selectAt(idx)
    }
  }

  const selectAt = (idx: number) => {
    if (isSelectedAt(idx)) return

    let transform: (val: Collection.Selection) => Collection.Selection

    switch (selectionMode) {
      case 'multiple': {
        transform = val => sortIndices([...val.filter(t => t !== idx), idx])
        break
      }
      case 'single': {
        transform = _ => [idx]
        break
      }
      default:
        return
    }

    const oldValue = normalizedSelection
    const newValue = transform(normalizedSelection)

    handleSelectionChange(oldValue, newValue)
  }

  const deselectAt = (idx: number) => {
    if (!isSelectedAt(idx)) return

    const transform = (val: Collection.Selection) => val.filter(t => t !== idx)
    const oldValue = normalizedSelection
    const newValue = transform(normalizedSelection)

    handleSelectionChange(oldValue, newValue)
  }

  const activateAt = (idx: number) => {
    onActivateAt?.(idx)

    if (selectionMode === 'none') return

    if (isSelectionTogglable) {
      toggleAt(idx)
    } else {
      selectAt(idx)
    }
  }

  const handleSelectionChange = (oldVal: Collection.Selection | undefined, newVal: Collection.Selection) => {
    if (isDeepEqual(oldVal, newVal)) return

    onSelectionChange?.(newVal)
  }

  useEffect(() => {
    if (isDeepEqual(unnormalizedSelection, normalizedSelection)) return

    onSelectionChange?.(normalizedSelection)
  }, [normalizedSelection, onSelectionChange, unnormalizedSelection])

  const fixedStyles = getFixedStyles({ itemLength, itemPadding, layout, numSegments, orientation })
  const role = layout === 'grid' ? 'gridcell' : (selectionMode === 'none' ? 'listitem' : 'option')

  return (
    <div
      {...props}
      ref={ref}
      style={styles(style, fixedStyles.root)}
      aria-multiselectable={selectionMode === 'multiple'}
      role={layout === 'grid' ? 'grid' : (selectionMode === 'none' ? 'list' : 'listbox')}
    >
      {items.map((child, idx) => {
        const key = (child as any).key ?? idx
        const isSelected = isSelectedAt(idx)
        const itemStyles = styles(fixedStyles.item, {
          pointerEvents: isSelectionTogglable !== true && isSelected ? 'none' : 'auto',
          ...idx >= itemCount - 1 ? {} : {
            ...layout === 'list' ? {
              ...orientation === 'vertical' ? {
                marginBottom: `${itemPadding}px`,
              } : {
                marginRight: `${itemPadding}px`,
              },
            } : {},
          },
        })

        return (
          <Collection.ItemContext key={key} value={{ index: idx, isSelected }}>
            <Styled
              {...{ [Collection.DataAttributes.active]: isSelected ? '' : undefined }}
              style={itemStyles}
              aria-selected={isSelected}
              element={components.item ?? <Collection.Item/>}
              role={role}
              selectionMode={selectionMode}
              onActivateAt={onActivateAt}
              onClick={() => activateAt(idx)}
            >
              {child}
            </Styled>
          </Collection.ItemContext>
        )
      })}
    </div>
  )
}

export namespace Collection {
  /**
   * Names of the data attributes set by {@link Collection}.
   */
  export const DataAttributes = {
    active: 'data-active',
  } as const

  /**
   * Type describing the layout orientation of items in {@link Collection}.
   */
  export type Orientation = 'horizontal' | 'vertical'

  /**
   * Type describing the layout appearance of {@link Collection}:
   *   - `list`: Items will be laid out in a list.
   *   - `grid`: Items will be laid out in a grid.
   */
  export type Layout = 'grid' | 'list'

  /**
   * Type describing the item selection behavior of {@link Collection}:
   *   - `none`: No selection permitted at all.
   *   - `single`: Only one item can be selected at a time (the previously
   *               selected item will be automatically deselected).
   *   - `multiple`: Multiple items can be selected simultaneously.
   */
  export type SelectionMode = 'multiple' | 'none' | 'single'

  /**
   * Type describing the current item selection of {@link Collection}, composed
   * of an array of indices of items that are selected. If the selection mode of
   * the {@link Collection} is `single`, only one index is expected in this
   * array.
   */
  export type Selection = number[]

  /**
   * Type describing the props of {@link Collection}.
   */
  export type Props = {
    /**
     * Ref to the root element.
     */
    ref?: Ref<HTMLDivElement>

    /**
     * Indicates if item selection can be toggled, i.e. they can be deselected
     * if selected again.
     *
     * @default false
     */
    isSelectionTogglable?: boolean

    /**
     * Optional length (in pixels) of each item. Length refers to the height in
     * vertical orientation and width in horizontal orientation.
     */
    itemLength?: number

    /**
     * Padding between every item (in pixels).
     *
     * @default 0
     */
    itemPadding?: number

    /**
     * Specifies the layout appearance of this component.
     *
     * @see {@link Layout}
     *
     * @default 'list'
     */
    layout?: Layout

    /**
     * Specifies the number of columns of this collection if the orientation is
     * `vertical` or number of rows if the orientation is `horizontal`. This
     * property is only used if the layout is set to `grid`.
     *
     * @default 1
     */
    numSegments?: number

    /**
     * Orientation of the component.
     *
     * @see {@link Orientation}
     *
     * @default 'vertical'
     */
    orientation?: Orientation

    /**
     * The selected indices. Indices out of range are ignored. If
     * `selectionMode` is `single`, only the last index is used; if `none`, the
     * selection is ignored.
     *
     * @see {@link Selection}
     *
     * @default []
     */
    selection?: Selection

    /**
     * The item selection behavior.
     *
     * @see {@link SelectionMode}
     *
     * @default 'none'
     */
    selectionMode?: SelectionMode

    /**
     * Handler invoked when an item is activated (i.e. clicked), before any
     * resulting `onSelectionChange`.
     *
     * @param index Item index.
     */
    onActivateAt?: (index: number) => void

    /**
     * Handler invoked when the selected items changed.
     *
     * @param selection Indices of selected items.
     */
    onSelectionChange?: (selection: Selection) => void
  } & HTMLAttributes<HTMLDivElement>

  /**
   * Type describing the value provided by {@link ItemContext} for each item.
   */
  export type ItemContextValue = {
    index: number
    isSelected: boolean
  }

  /**
   * Context providing the current item's `index` and `isSelected` state to
   * each item in the collection.
   */
  export const ItemContext = createContext<ItemContextValue | undefined>(undefined)

  /**
   * Component holding all items of a {@link Collection}. Each child becomes one
   * item. This component does not render an element of its own.
   */
  export const Content = ({ children }: { children?: ReactNode }) => children

  /**
   * Component wrapping each item in a {@link Collection}. Renders a `<button>`
   * if items are activatable or selectable, otherwise a `<div>`.
   */
  export const Item = ({ children, selectionMode, onActivateAt, ...props }: HTMLAttributes<HTMLButtonElement | HTMLDivElement> & Pick<Collection.Props, 'onActivateAt' | 'selectionMode'>) => {
    if (onActivateAt || selectionMode === 'single' || selectionMode === 'multiple') {
      return (<button {...props}>{children}</button>)
    } else {
      return (<div {...props}>{children}</div>)
    }
  }

  /**
   * Hook for reading the current item's `index` and `isSelected` state from
   * within a {@link Collection} item's subtree.
   *
   * @throws Error if the hook is called outside of a `Collection.Content`
   *         subtree.
   */
  export function useItem(): ItemContextValue {
    const ctx = use(ItemContext)
    if (!ctx) throw Error('[etudes::Collection] useItem is called outside of a Collection.Content subtree')

    return ctx
  }
}

// #region Styles

function getFixedStyles({ itemLength = NaN, itemPadding = 0, layout = 'collection', numSegments = 1, orientation = 'vertical' }) {
  return asStyleDict({
    item: {
      counterIncrement: 'item-counter',
      flex: '0 0 auto',
      ...layout === 'list' ? {
        ...orientation === 'vertical' ? {
          height: isNaN(itemLength) ? undefined : `${itemLength}px`,
          width: '100%',
        } : {
          height: '100%',
          width: isNaN(itemLength) ? undefined : `${itemLength}px`,
        },
      } : {},
    },
    root: {
      counterReset: 'item-counter',
      listStyle: 'none',
      ...layout === 'list' ? {
        alignItems: 'flex-start',
        display: 'flex',
        flex: '0 0 auto',
        flexDirection: orientation === 'horizontal' ? 'row' : 'column',
        justifyContent: 'flex-start',
      } : {
        display: 'grid',
        gap: `${itemPadding}px`,
        ...orientation === 'vertical' ? {
          gridAutoFlow: 'row',
          gridAutoRows: isNaN(itemLength) ? undefined : `${itemLength}px`,
          gridTemplateColumns: `repeat(${numSegments}, 1fr)`,
        } : {
          gridAutoColumns: isNaN(itemLength) ? undefined : `${itemLength}px`,
          gridAutoFlow: 'column',
          gridTemplateRows: `repeat(${numSegments}, 1fr)`,
        },
      },
    },
  })
}

// #endregion

// #region Utilities

function isIndexOutOfRange(index: number, itemCount: number) {
  if (isNaN(index)) return true
  if (index >= itemCount) return true
  if (index < 0) return true

  return false
}

function sanitizeSelection(indices: Collection.Selection, itemCount: number) {
  return sortIndices(indices).filter(t => !isIndexOutOfRange(t, itemCount))
}

function normalizeSelection(selection: Collection.Selection, selectionMode: Collection.SelectionMode): Collection.Selection {
  switch (selectionMode) {
    case 'multiple':
      return selection
    case 'none':
      return []
    case 'single':
      return selection.slice(-1)
  }
}

function sortIndices(indices: number[]): number[] {
  return indices.sort((a, b) => a - b)
}

// #endregion

// #region Development

if (process.env.NODE_ENV === 'development') {
  Collection.displayName = 'Collection'
  Collection.Content.displayName = 'Collection.Content'
  Collection.Item.displayName = 'Collection.Item'
}

// #endregion
