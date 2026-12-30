import isDeepEqual from 'fast-deep-equal/react.js'
import { Children, createContext, type HTMLAttributes, isValidElement, type ReactElement, type ReactNode, type Ref, use, useEffect, useLayoutEffect, useState } from 'react'
import { Rect, Size } from 'spase'

import { useRefList } from '../hooks/useRefList.js'
import { asComponentDict } from '../utils/asComponentDict.js'
import { asStyleDict } from '../utils/asStyleDict.js'
import { styles } from '../utils/styles.js'
import { Collection } from './Collection.js'
import { Styled } from './Styled.js'

/**
 * A collection of selectable items grouped into collapsible sections, in
 * horizontal or vertical orientation.
 *   - Sections are the {@link Accordion.Section} children of
 *     {@link Accordion.Content}
 *   - Items are the children of each {@link Accordion.Section}
 *   - Each item is wrapped in an {@link Accordion.Item}
 *   - Children of {@link Accordion.Header}, if any, replace the label
 *
 * ```tsx
 * <Accordion>
 *   <Accordion.Content>
 *     <Accordion.Section label='A'>{...items}</Accordion.Section>
 *     <Accordion.Section label='B'>{...items}</Accordion.Section>
 *   </Accordion.Content>
 *   <Accordion.Header/>       // Header template, rendered once per section
 *   <Accordion.ExpandIcon/>   // Icon inside each header when expanded
 *   <Accordion.CollapseIcon/> // Icon inside each header when collapsed
 *   <Accordion.Item/>         // Wrapper template, rendered once per item
 * </Accordion>
 * ```
 *
 * @exports Accordion.DataAttributes Names of the data attributes.
 * @exports Accordion.CollapseIcon Component for the collapse icon of each
 *                                 section.
 * @exports Accordion.Content Component holding all sections.
 * @exports Accordion.ExpandIcon Component for the expand icon of each section.
 * @exports Accordion.Header Component for each section header.
 * @exports Accordion.Item Component wrapping each item in each section.
 * @exports Accordion.Section Component for each section.
 * @exports Accordion.useItem Hook for reading the current item's index and
 *                            selection state from within an item's subtree.
 * @exports Accordion.useSection Hook for reading the current section's index
 *                               and collapsed state from within a section's
 *                               subtree.
 * @exports Accordion.useSelection Hook for reading the current selection from
 *                                 anywhere within the accordion.
 */
export function Accordion({
  ref,
  style,
  children,
  expandedSectionIndices,
  orientation = 'vertical',
  sectionPadding = 0,
  selection,
  selectionMode = 'single',
  shouldAutoCollapse = false,
  onActivateAt,
  onCollapseSectionAt,
  onExpandedSectionsChange,
  onExpandSectionAt,
  onSelectionChange,
  ...props
}: Accordion.Props) {
  const components = asComponentDict(children, {
    collapseIcon: Accordion.CollapseIcon,
    content: Accordion.Content,
    expandIcon: Accordion.ExpandIcon,
    header: Accordion.Header,
    item: Accordion.Item,
  })

  const [headerSizes, setHeaderSizes] = useState<Size.Size[]>([])
  const [headerRefs, setHeaderRefAt] = useRefList<HTMLDivElement>()

  const sections = getSections(components.content?.props.children)
  const numSections = sections.length
  const itemCounts = sections.map(t => Children.toArray(t.props.children).length)
  const unnormalizedSelection = sanitizeSelection(selection ?? {}, itemCounts)
  const normalizedSelection = normalizeSelection(unnormalizedSelection, selectionMode)
  const sanitizedExpandedSectionIndices = sanitizeExpandedSectionIndices(expandedSectionIndices ?? [], numSections)
  const headerChildren = components.header?.props.children

  const isSectionExpandedAt = (idx: number) => {
    return sanitizedExpandedSectionIndices.indexOf(idx) >= 0
  }

  const toggleSectionAt = (idx: number) => {
    let transform: (val: number[]) => number[]

    if (isSectionExpandedAt(idx)) {
      transform = val => val.filter(t => t !== idx)
    } else if (shouldAutoCollapse) {
      transform = _ => [idx]
    } else {
      transform = val => [...val.filter(t => t !== idx), idx]
    }

    handleExpandedSectionsChange(sanitizedExpandedSectionIndices, transform(sanitizedExpandedSectionIndices))
  }

  const handleSectionSelectionChange = (idx: number, sel: Collection.Selection) => {
    const newValue = selectionMode === 'single' && sel.length > 0
      ? { [idx]: sel }
      : { ...normalizedSelection, [idx]: sel }

    handleSelectionChange(normalizedSelection, newValue)
  }

  const handleExpandedSectionsChange = (oldVal: number[] | undefined, newVal: number[]) => {
    if (isDeepEqual(oldVal, newVal)) return

    const collapsed = oldVal?.filter(t => newVal.indexOf(t) === -1) ?? []
    const expanded = newVal.filter(t => oldVal?.indexOf(t) === -1)

    collapsed.forEach(t => onCollapseSectionAt?.(t))
    expanded.forEach(t => onExpandSectionAt?.(t))

    onExpandedSectionsChange?.(newVal)
  }

  const handleSelectionChange = (oldVal: Accordion.Selection | undefined, newVal: Accordion.Selection) => {
    if (isDeepEqual(oldVal, newVal)) return

    onSelectionChange?.(newVal)
  }

  useLayoutEffect(() => {
    const elements = headerRefs.current.slice(0, numSections)

    const observer = new ResizeObserver(() => {
      const newSizes = elements.map(el => el ? Rect.size(Rect.from(el)) : Size.zero)

      setHeaderSizes(prev => isSizeListEqual(prev, newSizes) ? prev : newSizes)
    })

    elements.forEach(el => el && observer.observe(el))

    return () => {
      observer.disconnect()
    }
  }, [headerRefs, numSections])

  useEffect(() => {
    if (isDeepEqual(unnormalizedSelection, normalizedSelection)) return

    onSelectionChange?.(normalizedSelection)
  }, [normalizedSelection, onSelectionChange, unnormalizedSelection])

  const fixedStyles = getFixedStyles({ orientation })

  return (
    <div
      ref={ref}
      style={styles(style, fixedStyles.root)}
      {...props}
    >
      <Accordion.SelectionContext value={normalizedSelection}>
        {sections.map((section, sectionIndex) => {
          const key = section.key ?? sectionIndex
          const { children: sectionChildren, config, domProps } = splitSectionProps(section.props)
          const {
            collectionPadding = 0,
            itemLength = 50,
            itemPadding = 0,
            label,
            layout = 'list',
            maxVisible = -1,
            numSegments = 1,
            isSelectionTogglable,
          } = config
          const items = Children.toArray(sectionChildren)
          const allVisible = layout === 'list' ? items.length : Math.ceil(items.length / numSegments)
          const numVisible = maxVisible < 0 ? allVisible : Math.min(allVisible, maxVisible)
          const maxLength = itemLength * numVisible + itemPadding * (numVisible - 1)
          const isCollapsed = !isSectionExpandedAt(sectionIndex)
          const headerSize = headerSizes[sectionIndex] ?? Size.zero
          const sectionWidth = isCollapsed ? headerSize.width : maxLength + headerSize.width + collectionPadding
          const sectionHeight = isCollapsed ? headerSize.height : maxLength + headerSize.height + collectionPadding
          const dataAttributes = {
            [Accordion.DataAttributes.collapsed]: isCollapsed ? '' : undefined,
            [Accordion.DataAttributes.expanded]: isCollapsed ? undefined : '',
          }

          return (
            <Accordion.SectionContext
              key={key}
              value={{ index: sectionIndex, isCollapsed }}
            >
              <div
                {...domProps}
                {...dataAttributes}
                style={styles(domProps.style, fixedStyles.section, orientation === 'vertical' ? {
                  marginTop: sectionIndex === 0 ? '0px' : `${sectionPadding}px`,
                  ...headerSize.height > 0 ? {
                    height: `${sectionHeight}px`,
                  } : {
                    visibility: 'hidden',
                  },
                } : {
                  marginLeft: sectionIndex === 0 ? '0px' : `${sectionPadding}px`,
                  ...headerSize.width > 0 ? {
                    width: `${sectionWidth}px`,
                  } : {
                    visibility: 'hidden',
                  },
                })}
              >
                <div
                  ref={setHeaderRefAt(sectionIndex)}
                  style={styles(fixedStyles.headerContainer)}
                >
                  <Styled
                    {...dataAttributes}
                    style={styles(fixedStyles.header)}
                    aria-expanded={!isCollapsed}
                    element={components.header ?? <Accordion.Header/>}
                    role='button'
                    onClick={() => toggleSectionAt(sectionIndex)}
                  >
                    {headerChildren ?? <span>{label}</span>}
                    {components.expandIcon && (
                      <Styled
                        {...dataAttributes}
                        style={styles(isCollapsed ? fixedStyles.collapseIcon : fixedStyles.expandIcon)}
                        element={isCollapsed ? (components.collapseIcon ?? components.expandIcon) : components.expandIcon}
                      />
                    )}
                  </Styled>
                </div>
                <div
                  style={styles({
                    pointerEvents: isCollapsed ? 'none' : 'auto',
                  }, orientation === 'vertical' ? {
                    height: `${maxLength}px`,
                    marginTop: `${collectionPadding}px`,
                    overflowY: maxVisible < 0 || maxVisible >= allVisible ? 'hidden' : 'scroll',
                    width: '100%',
                  } : {
                    height: '100%',
                    marginLeft: `${collectionPadding}px`,
                    overflowX: maxVisible < 0 || maxVisible >= allVisible ? 'hidden' : 'scroll',
                    width: `${maxLength}px`,
                  })}
                  role='region'
                >
                  <Collection
                    {...dataAttributes}
                    style={styles(orientation === 'vertical' ? { width: '100%' } : { height: '100%' })}
                    itemLength={itemLength}
                    itemPadding={itemPadding}
                    layout={layout}
                    numSegments={numSegments}
                    orientation={orientation}
                    selection={normalizedSelection[sectionIndex] ?? []}
                    selectionMode={selectionMode}
                    isSelectionTogglable={isSelectionTogglable}
                    onActivateAt={itemIndex => onActivateAt?.(itemIndex, sectionIndex)}
                    onSelectionChange={sectionSelection => handleSectionSelectionChange(sectionIndex, sectionSelection)}
                  >
                    <Collection.Content>{items}</Collection.Content>
                    {components.item ?? <Accordion.Item/>}
                  </Collection>
                </div>
              </div>
            </Accordion.SectionContext>
          )
        })}
      </Accordion.SelectionContext>
    </div>
  )
}

export namespace Accordion {
  /**
   * Names of the data attributes set by {@link Accordion}.
   */
  export const DataAttributes = {
    active: Collection.DataAttributes.active,
    collapsed: 'data-collapsed',
    expanded: 'data-expanded',
  } as const

  /**
   * Type describing the current item selection of {@link Accordion}, composed
   * of a dictionary whose key corresponds to the section index and value
   * corresponds to an array of selected item indices within that section. If
   * the selection mode of the {@link Accordion} is `single`, at most one
   * section has a non-empty array, holding exactly one index.
   */
  export type Selection = Record<number, number[]>

  /**
   * Type describing the layout props of each section in {@link Accordion}.
   * Props inherited from {@link Collection} keep their defaults, except
   * `itemLength`, which defaults to `50`.
   */
  export type SectionConfig = {
    /**
     * Padding (in pixels) between the section header and the internal
     * collection.
     *
     * @default 0
     */
    collectionPadding?: number

    /**
     * Label for the section header. Ignored if {@link Accordion.Header} has
     * children.
     */
    label?: ReactNode

    /**
     * Maximum number of visible rows (if section orientation is `vertical`) or
     * columns (if section orientation is `horizontal`). If number of rows
     * exceeds the number of visible, a scrollbar will be put in place.
     *
     * @default -1
     */
    maxVisible?: number
  } & Pick<Collection.Props, 'isSelectionTogglable' | 'itemLength' | 'itemPadding' | 'layout' | 'numSegments'>

  /**
   * Type describing the props of {@link Accordion.Section}.
   */
  export type SectionProps = HTMLAttributes<HTMLDivElement> & SectionConfig

  /**
   * Type describing the props of {@link Accordion}.
   */
  export type Props = {
    /**
     * Ref to the root element.
     */
    ref?: Ref<HTMLDivElement>

    /**
     * Specifies if expanded sections should automatically collapse upon
     * expanding another section.
     *
     * @default false
     */
    shouldAutoCollapse?: boolean

    /**
     * Indices of sections that are expanded.
     *
     * @default []
     */
    expandedSectionIndices?: number[]

    /**
     * Orientation of this component.
     *
     * @see {@link Collection.Orientation}
     *
     * @default 'vertical'
     */
    orientation?: Collection.Orientation

    /**
     * Padding (in pixels) between each section.
     *
     * @default 0
     */
    sectionPadding?: number

    /**
     * Indices of selected items per section. Indices out of range are ignored.
     * If `selectionMode` is `single`, only the last index of the last section
     * with a selection is used; if `none`, the selection is ignored.
     *
     * @see {@link Selection}
     *
     * @default {}
     */
    selection?: Selection

    /**
     * The item selection behavior, applied across all sections: in `single`
     * mode, selecting an item in one section deselects any item in another.
     *
     * @see {@link Collection.SelectionMode}
     *
     * @default 'single'
     */
    selectionMode?: Collection.SelectionMode

    /**
     * Handler invoked when an item is activated (i.e. clicked) in a section,
     * before any resulting `onSelectionChange`.
     *
     * @param itemIndex Item index.
     * @param sectionIndex Section index.
     */
    onActivateAt?: (itemIndex: number, sectionIndex: number) => void

    /**
     * Handler invoked when a section is collapsed. The order of handlers
     * invoked when any section expansion changes take place is:
     *   1. `onCollapseSectionAt`
     *   2. `onExpandSectionAt`
     *
     * @param sectionIndex Section index.
     */
    onCollapseSectionAt?: (sectionIndex: number) => void

    /**
     * Handler invoked when the expansion state of any section changes.
     *
     * @param expandedSectionIndices Indices of sections that are expanded.
     */
    onExpandedSectionsChange?: (expandedSectionIndices: number[]) => void

    /**
     * Handler invoked when a section is expanded. The order of handlers invoked
     * when any section expansion changes take place is:
     *   1. `onCollapseSectionAt`
     *   2. `onExpandSectionAt`
     *
     * @param sectionIndex Section index.
     */
    onExpandSectionAt?: (sectionIndex: number) => void

    /**
     * Handler invoked when selected items have changed.
     *
     * @param selection Dictionary of indices of selected items per section.
     */
    onSelectionChange?: (selection: Selection) => void
  } & HTMLAttributes<HTMLDivElement>

  /**
   * Type describing the value provided by {@link SectionContext}.
   */
  export type SectionContextValue = {
    index: number
    isCollapsed: boolean
  }

  /**
   * Context providing the current selection to all descendants of an
   * {@link Accordion}.
   */
  export const SelectionContext = createContext<Selection | undefined>(undefined)

  /**
   * Context providing the current section's `index` and `isCollapsed` state to
   * each section of an {@link Accordion}.
   */
  export const SectionContext = createContext<SectionContextValue | undefined>(undefined)

  /**
   * Component holding all sections of an {@link Accordion}. Each child must be
   * an {@link Accordion.Section}. This component does not render an element of
   * its own.
   */
  export const Content = ({ children }: { children?: ReactNode }) => children

  /**
   * Component for each section in an {@link Accordion}. Its children are the
   * items of the section.
   */
  export const Section = ({ children, collectionPadding, itemLength, itemPadding, label, layout, maxVisible, numSegments, isSelectionTogglable, ...props }: SectionProps) => (
    <div {...props}>{children}</div>
  )

  /**
   * Component for each section header of an {@link Accordion}. If children are
   * provided, they replace the default label.
   */
  export const Header = ({ children, ...props }: HTMLAttributes<HTMLButtonElement>) => (
    <button {...props}>{children}</button>
  )

  /**
   * Component for the expand icon of each section of an {@link Accordion}.
   */
  export const ExpandIcon = ({ children, ...props }: HTMLAttributes<HTMLDivElement>) => (
    <figure {...props}>{children}</figure>
  )

  /**
   * Component for the collapse icon of each section of an {@link Accordion}.
   */
  export const CollapseIcon = ({ children, ...props }: HTMLAttributes<HTMLDivElement>) => (
    <figure {...props}>{children}</figure>
  )

  /**
   * Component wrapping each item of each section of an {@link Accordion}.
   */
  export const Item = Collection.Item

  /**
   * Hook for reading the current item's `index` (within its section) and
   * `isSelected` state from within an {@link Accordion} item's subtree.
   */
  export const useItem = Collection.useItem

  /**
   * Hook for reading the current section's `index` and `isCollapsed` state
   * from within the subtree of a section (header or items) of an
   * {@link Accordion}.
   *
   * @throws Error if the hook is called outside of a section subtree.
   */
  export function useSection(): SectionContextValue {
    const ctx = use(SectionContext)
    if (!ctx) throw Error('[etudes::Accordion] useSection is called outside of an Accordion.Section subtree')

    return ctx
  }

  /**
   * Hook for reading the current selection from anywhere within an
   * {@link Accordion}.
   *
   * @throws Error if the hook is called outside of an `Accordion` subtree.
   */
  export function useSelection(): Selection {
    const ctx = use(SelectionContext)
    if (!ctx) throw Error('[etudes::Accordion] useSelection is called outside of an Accordion subtree')

    return ctx
  }
}

// #region Styles

function getFixedStyles({ orientation = 'vertical' }) {
  return asStyleDict({
    collapseIcon: {
      pointerEvents: 'none',
      zIndex: 1,
    },
    expandIcon: {
      pointerEvents: 'none',
      zIndex: 1,
    },
    header: {
      cursor: 'pointer',
      margin: '0',
      ...orientation === 'vertical' ? {
        width: '100%',
      } : {
        height: '100%',
      },
    },
    headerContainer: {
      flexShrink: '0',
      ...orientation === 'vertical' ? {
        width: '100%',
      } : {
        height: '100%',
      },
    },
    root: {
      alignItems: 'center',
      boxSizing: 'border-box',
      display: 'flex',
      flex: '0 0 auto',
      justifyContent: 'flex-start',
      padding: '0',
      ...orientation === 'vertical' ? {
        flexDirection: 'column',
        height: 'auto',
      } : {
        flexDirection: 'row',
        width: 'auto',
      },
    },
    section: {
      alignItems: 'flex-start',
      display: 'flex',
      flex: '0 0 auto',
      justifyContent: 'flex-start',
      margin: '0',
      overflow: 'hidden',
      padding: '0',
      ...orientation === 'vertical' ? {
        flexDirection: 'column',
        width: '100%',
      } : {
        flexDirection: 'row',
        height: '100%',
      },
    },
  })
}

// #endregion

// #region Utilities

function getSections(children: ReactNode): ReactElement<Accordion.SectionProps>[] {
  return Children.toArray(children).filter((child): child is ReactElement<Accordion.SectionProps> => {
    if (isValidElement(child) && child.type === Accordion.Section) return true

    console.error('[etudes::Accordion] Only Accordion.Section is allowed as a child of Accordion.Content')

    return false
  })
}

function splitSectionProps({ children, collectionPadding, itemLength, itemPadding, label, layout, maxVisible, numSegments, isSelectionTogglable, ...domProps }: Accordion.SectionProps) {
  return {
    children,
    config: { collectionPadding, itemLength, itemPadding, label, layout, maxVisible, numSegments, isSelectionTogglable } as Accordion.SectionConfig,
    domProps,
  }
}

function isSectionIndexOutOfRange(sectionIndex: number, numSections: number) {
  if (sectionIndex >= numSections) return true
  if (sectionIndex < 0) return true

  return false
}

function isItemIndexOutOfRange(itemIndex: number, sectionIndex: number, itemCounts: number[]) {
  if (isSectionIndexOutOfRange(sectionIndex, itemCounts.length)) return true
  if (itemIndex >= itemCounts[sectionIndex]) return true
  if (itemIndex < 0) return true

  return false
}

function sanitizeExpandedSectionIndices(sectionIndices: number[], numSections: number) {
  return sortIndices(sectionIndices).filter(t => !isSectionIndexOutOfRange(t, numSections))
}

function sanitizeSelection(selection: Accordion.Selection, itemCounts: number[]) {
  const newValue: Accordion.Selection = {}

  for (let sectionIndex = 0; sectionIndex < itemCounts.length; sectionIndex++) {
    const indices = sortIndices([...selection[sectionIndex] ?? []])

    newValue[sectionIndex] = indices.filter(t => !isItemIndexOutOfRange(t, sectionIndex, itemCounts))
  }

  return newValue
}

function normalizeSelection(selection: Accordion.Selection, selectionMode: Collection.SelectionMode): Accordion.Selection {
  const clearAll = () => Object.fromEntries(Object.keys(selection).map(sectionIndex => [sectionIndex, []]))

  switch (selectionMode) {
    case 'multiple':
      return selection
    case 'none':
      return clearAll()
    case 'single': {
      const lastSectionIndex = Object.keys(selection).findLast(sectionIndex => selection[Number(sectionIndex)].length > 0)
      if (lastSectionIndex === undefined) return clearAll()

      return { ...clearAll(), [lastSectionIndex]: selection[Number(lastSectionIndex)].slice(-1) }
    }
  }
}

function isSizeListEqual(a: Size.Size[], b: Size.Size[]) {
  return a.length === b.length && a.every((size, idx) => Size.isEqual(size, b[idx]))
}

function sortIndices(indices: number[]): number[] {
  return indices.sort((a, b) => a - b)
}

// #endregion

// #region Development

if (process.env.NODE_ENV === 'development') {
  Accordion.displayName = 'Accordion'
  Accordion.Content.displayName = 'Accordion.Content'
  Accordion.Section.displayName = 'Accordion.Section'
  Accordion.Header.displayName = 'Accordion.Header'
  Accordion.ExpandIcon.displayName = 'Accordion.ExpandIcon'
  Accordion.CollapseIcon.displayName = 'Accordion.CollapseIcon'
}

// #endregion
