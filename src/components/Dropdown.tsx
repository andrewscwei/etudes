import clsx from 'clsx'
import { Children, createContext, type HTMLAttributes, type Ref, use, useEffect, useRef, useState } from 'react'

import { useLatest } from '../hooks/useLatest.js'
import { useMergedRef } from '../hooks/useMergedRef.js'
import { useRect } from '../hooks/useRect.js'
import { asComponentDict } from '../utils/asComponentDict.js'
import { asStyleDict } from '../utils/asStyleDict.js'
import { styles } from '../utils/styles.js'
import { Collection as _Collection } from './Collection.js'
import { Styled } from './Styled.js'

/**
 * A dropdown of selectable items that is invertible (i.e. can "dropup"
 * instead), in horizontal or vertical orientation.
 *    - Items are the children of {@link Dropdown.Content}
 *    - Each item is wrapped in a {@link Dropdown.Item}
 *    - Children of {@link Dropdown.Toggle}, if any, replace the label
 *
 * ```tsx
 * <Dropdown>
 *   <Dropdown.Toggle/>       // Toggle button
 *   <Dropdown.ExpandIcon/>   // Icon inside the toggle when expanded
 *   <Dropdown.CollapseIcon/> // Icon inside the toggle when collapsed
 *   <Dropdown.Collection/>   // Container of the items
 *   <Dropdown.Content>{...items}</Dropdown.Content>
 *   <Dropdown.Item/>         // Wrapper template, rendered once per item
 * </Dropdown>
 * ```
 *
 * @exports Dropdown.CollapseIcon Component for the collapse icon.
 * @exports Dropdown.Collection Component for the collection of items.
 * @exports Dropdown.Content Component holding all items.
 * @exports Dropdown.ExpandIcon Component for the expand icon.
 * @exports Dropdown.Item Component wrapping each item.
 * @exports Dropdown.Toggle Component for the toggle button.
 * @exports Dropdown.useItem Hook for reading the current item's index and
 *                           selection state from within an item's subtree.
 * @exports Dropdown.useSelection Hook for reading the current selection from
 *                                anywhere within the dropdown.
 * @exports Dropdown.useToggle Hook for reading the collapsed state from within
 *                             the toggle's subtree.
 */
export function Dropdown({
  className,
  ref,
  style,
  children,
  collectionPadding = 0,
  itemLength: externalItemLength,
  itemPadding = 0,
  label,
  layout = 'list',
  maxVisibleItems = -1,
  numSegments = 1,
  orientation = 'vertical',
  selection: externalSelection = [],
  selectionMode = 'single',
  isCollapsed: externalIsCollapsed,
  isInverted = false,
  isSelectionTogglable = false,
  shouldCollapseOnSelect = true,
  onActivateAt,
  onCollapse,
  onExpand,
  onSelectionChange,
  ...props
}: Dropdown.Props) {
  const components = asComponentDict(children, {
    collapseIcon: Dropdown.CollapseIcon,
    collection: Dropdown.Collection,
    content: Dropdown.Content,
    expandIcon: Dropdown.ExpandIcon,
    item: Dropdown.Item,
    toggle: Dropdown.Toggle,
  })

  const [isCollapsed, setIsCollapsed] = useState(externalIsCollapsed ?? true)
  const [prevExternalIsCollapsed, setPrevExternalIsCollapsed] = useState(externalIsCollapsed)

  const bodyRef = useRef<HTMLDivElement>(null)
  const { ref: setRectRef, rect: bodyRect } = useRect<HTMLDivElement>()
  const setBodyRef = useMergedRef(bodyRef, setRectRef)

  const expand = () => {
    if (!isCollapsed) return

    setIsCollapsed(false)
    onExpand?.()
  }

  const collapse = () => {
    if (isCollapsed) return

    setIsCollapsed(true)
    onCollapse?.()
  }

  const handleToggle = () => {
    if (isCollapsed) {
      expand()
    } else {
      collapse()
    }
  }

  const handleSelectionChange = (newVal: Dropdown.Selection) => {
    onSelectionChange?.(newVal)

    const hasNewlySelectedItem = newVal.some(t => selection.indexOf(t) === -1)

    if (hasNewlySelectedItem && selectionMode === 'single' && shouldCollapseOnSelect) {
      collapse()
    }
  }

  const collapseRef = useLatest(collapse)

  if (externalIsCollapsed !== prevExternalIsCollapsed) {
    setPrevExternalIsCollapsed(externalIsCollapsed)

    if (externalIsCollapsed !== undefined) {
      setIsCollapsed(externalIsCollapsed)
    }
  }

  useEffect(() => {
    const clickOutsideHandler = (event: MouseEvent) => {
      if (isCollapsed) return
      if (!(event.target instanceof Node)) return

      let isOutside = true
      let node = event.target

      while (node) {
        if (node === bodyRef.current) {
          isOutside = false
          break
        }

        if (!node.parentNode) break

        node = node.parentNode
      }

      if (!isOutside) return

      collapseRef.current()
    }

    window.addEventListener('click', clickOutsideHandler)

    return () => {
      window.removeEventListener('click', clickOutsideHandler)
    }
  }, [collapseRef, isCollapsed])

  const numItems = Children.toArray(components.content?.props.children).length
  const numVisibleItems = getNumVisibleItems(numItems, maxVisibleItems, numSegments, layout)
  const itemLength = externalItemLength ?? (orientation === 'vertical' ? bodyRect.height : bodyRect.width)
  const menuLength = itemLength * numVisibleItems + itemPadding * (numVisibleItems - 1)
  const selection = sanitizeSelection(externalSelection, numItems)
  const toggleChildren = components.toggle?.props.children
  const fixedStyles = getFixedStyles({ collectionPadding, maxVisibleItems, menuLength, numItems, orientation, isCollapsed, isInverted })

  return (
    <div
      {...props}
      className={clsx(className, { collapsed: isCollapsed, expanded: !isCollapsed })}
      ref={ref}
      style={styles(style, fixedStyles.root)}
    >
      <div ref={setBodyRef} style={styles(fixedStyles.body)}>
        <Dropdown.SelectionContext value={selection}>
          <Dropdown.ToggleContext value={{ isCollapsed }}>
            <Styled
              className={clsx({ collapsed: isCollapsed, expanded: !isCollapsed })}
              style={styles(fixedStyles.toggle)}
              aria-expanded={!isCollapsed}
              aria-haspopup='listbox'
              element={components.toggle ?? <Dropdown.Toggle/>}
              onClick={handleToggle}
            >
              {toggleChildren ?? <span dangerouslySetInnerHTML={{ __html: label?.(selection) ?? '' }}/>}
              {components.expandIcon && (
                <Styled
                  className={clsx({ collapsed: isCollapsed, expanded: !isCollapsed })}
                  style={styles(isCollapsed ? fixedStyles.collapseIcon : fixedStyles.expandIcon)}
                  element={isCollapsed ? (components.collapseIcon ?? components.expandIcon) : components.expandIcon}
                />
              )}
            </Styled>
          </Dropdown.ToggleContext>
          <Styled
            key={orientation}
            style={styles(fixedStyles.collection)}
            element={components.collection ?? <Dropdown.Collection/>}
            itemLength={itemLength}
            itemPadding={itemPadding}
            layout={layout}
            numSegments={numSegments}
            orientation={orientation}
            selection={selection}
            selectionMode={selectionMode}
            isSelectionTogglable={isSelectionTogglable}
            onActivateAt={onActivateAt}
            onSelectionChange={handleSelectionChange}
          >
            {components.content ?? <Dropdown.Content/>}
            {components.item ?? <Dropdown.Item/>}
          </Styled>
        </Dropdown.SelectionContext>
      </div>
    </div>
  )
}

export namespace Dropdown {
  /**
   * Type describing the orientation of {@link Dropdown}.
   */
  export type Orientation = _Collection.Orientation

  /**
   * Type describing the current item selection of {@link Dropdown}, composed of
   * an array of indices of items that are selected. If the selection mode of
   * the {@link Dropdown} is `single`, only one index is expected in this array.
   */
  export type Selection = _Collection.Selection

  /**
   * Type describing the value provided by {@link ToggleContext}.
   */
  export type ToggleContextValue = {
    isCollapsed: boolean
  }

  /**
   * Type describing the props of {@link Dropdown}.
   */
  export type Props = _Collection.Props & {
    /**
     * Reference to the root element.
     */
    ref?: Ref<HTMLDivElement>

    /**
     * Specifies if the internal collection collapses when an item is selected.
     * This only works if `selectionMode` is `single`.
     */
    shouldCollapseOnSelect?: boolean

    /**
     * Padding (in pixels) between the toggle button and the internal
     * collection.
     */
    collectionPadding?: number

    /**
     * The label to appear on the toggle button, rendered as raw HTML via
     * `dangerouslySetInnerHTML`. Ignored if {@link Dropdown.Toggle} has
     * children.
     *
     * IMPORTANT: Sanitize the return value if needed.
     *
     * @param selection The current selection.
     */
    label?: (selection: Selection) => string

    /**
     * Specifies if the internal collection is collapsed.
     */
    isCollapsed?: boolean

    /**
     * Indicates if the component is inverted (i.e. "dropup" instead of dropdown).
     */
    isInverted?: boolean

    /**
     * Maximum number of items that are visible when the component expands. When
     * a value greater than or equal to 0 is specified, only that number of
     * items will be visible at a time and a scrollbar will appear to enable
     * scrolling to remaining items. Any value less than 0 indicates that all
     * items will be visible when the component expands.
     */
    maxVisibleItems?: number

    /**
     * Handler invoked when the component is collapsed.
     */
    onCollapse?: () => void

    /**
     * Handler invoked when the component is expanded.
     */
    onExpand?: () => void
  } & HTMLAttributes<HTMLDivElement>

  /**
   * Context providing the current selection to all descendants of a
   * {@link Dropdown}.
   */
  export const SelectionContext = createContext<Selection | undefined>(undefined)

  /**
   * Context providing the collapsed state to the toggle of a {@link Dropdown}.
   */
  export const ToggleContext = createContext<ToggleContextValue | undefined>(undefined)

  /**
   * Component for the collection of items in a {@link Dropdown}.
   */
  export const Collection = _Collection

  /**
   * Component holding all items of a {@link Dropdown}. Each child becomes one
   * item.
   */
  export const Content = _Collection.Content

  /**
   * Component for the collapse icon of a {@link Dropdown}.
   */
  export const CollapseIcon = ({ children, ...props }: HTMLAttributes<HTMLDivElement>) => (
    <figure {...props} aria-hidden={true}>{children}</figure>
  )

  /**
   * Component for the expand icon of a {@link Dropdown}.
   */
  export const ExpandIcon = ({ children, ...props }: HTMLAttributes<HTMLDivElement>) => (
    <figure {...props} aria-hidden={true}>{children}</figure>
  )

  /**
   * Component wrapping each item in a {@link Dropdown}.
   */
  export const Item = _Collection.Item

  /**
   * Component for the toggle button of a {@link Dropdown}. If children are
   * provided, they replace the default label.
   */
  export const Toggle = ({ children, ...props }: HTMLAttributes<HTMLButtonElement>) => (
    <button {...props}>{children}</button>
  )

  /**
   * Hook for reading the current item's `index` and `isSelected` state from
   * within a {@link Dropdown} item's subtree.
   */
  export const useItem = _Collection.useItem

  /**
   * Hook for reading the current selection from anywhere within a
   * {@link Dropdown}, e.g. the toggle or an item.
   *
   * @throws Error if the hook is called outside of a `Dropdown` subtree.
   */
  export function useSelection(): Selection {
    const ctx = use(SelectionContext)
    if (!ctx) throw Error('[etudes::Dropdown] useSelection is called outside of a Dropdown subtree')

    return ctx
  }

  /**
   * Hook for reading the collapsed state from within the subtree of a
   * {@link Dropdown}'s toggle.
   *
   * @throws Error if the hook is called outside of a `Dropdown.Toggle` subtree.
   */
  export function useToggle(): ToggleContextValue {
    const ctx = use(ToggleContext)
    if (!ctx) throw Error('[etudes::Dropdown] useToggle is called outside of a Dropdown.Toggle subtree')

    return ctx
  }
}

// #region Styles

function getFixedStyles({ collectionPadding = 0, maxVisibleItems = 0, menuLength = NaN, numItems = 0, orientation = 'vertical', isCollapsed = true, isInverted = false }) {
  return asStyleDict({
    body: {
      height: '100%',
      position: 'relative',
      width: '100%',
    },
    collapseIcon: {
      pointerEvents: 'none',
      zIndex: 1,
    },
    collection: {
      position: 'absolute',
      ...orientation === 'vertical' ? {
        height: isCollapsed ? '0px' : `${menuLength}px`,
        overflowY: maxVisibleItems !== -1 && maxVisibleItems < numItems ? 'scroll' : 'hidden',
        width: '100%',
        ...isInverted ? {
          bottom: '100%',
          marginBottom: `${collectionPadding}px`,
        } : {
          marginTop: `${collectionPadding}px`,
          top: '100%',
        },
      } : {
        height: '100%',
        overflowX: maxVisibleItems !== -1 && maxVisibleItems < numItems ? 'scroll' : 'hidden',
        width: isCollapsed ? '0px' : `${menuLength}px`,
        ...isInverted ? {
          marginRight: `${collectionPadding}px`,
          right: '100%',
        } : {
          left: '100%',
          marginLeft: `${collectionPadding}px`,
        },
      },
    },
    expandIcon: {
      pointerEvents: 'none',
      zIndex: 1,
    },
    root: {
      alignItems: 'center',
      display: 'flex',
      justifyContent: 'flex-start',
      overflow: 'visible',
      ...orientation === 'vertical' ? {
        flexDirection: isInverted ? 'column-reverse' : 'column',
      } : {
        flexDirection: isInverted ? 'row-reverse' : 'row',
      },
    },
    toggle: {
      height: '100%',
      left: '0',
      margin: '0',
      position: 'absolute',
      top: '0',
      width: '100%',
      zIndex: '1',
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

function sanitizeSelection(selection: Dropdown.Selection, itemCount: number) {
  return sortIndices(selection).filter(t => !isIndexOutOfRange(t, itemCount))
}

function sortIndices(indices: number[]): number[] {
  return indices.sort((a, b) => a - b)
}

function getNumVisibleItems(numItems: number, maxVisible: number, numSegments: number, layout: _Collection.Layout) {
  switch (layout) {
    case 'grid': {
      const numRows = numSegments < 1 ? numItems : Math.ceil(numItems / numSegments)
      return maxVisible < 0 ? numRows : Math.min(numRows, maxVisible)
    }
    default:
      return maxVisible < 0 ? numItems : Math.min(numItems, maxVisible)
  }
}

// #endregion

// #region Development

if (process.env.NODE_ENV === 'development') {
  Dropdown.displayName = 'Dropdown'
  Dropdown.CollapseIcon.displayName = 'Dropdown.CollapseIcon'
  Dropdown.Collection.displayName = 'Dropdown.Collection'
  Dropdown.Content.displayName = 'Dropdown.Content'
  Dropdown.ExpandIcon.displayName = 'Dropdown.ExpandIcon'
  Dropdown.Item.displayName = 'Dropdown.Item'
  Dropdown.Toggle.displayName = 'Dropdown.Toggle'
}

// #endregion
