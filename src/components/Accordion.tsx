import clsx from 'clsx'
import isDeepEqual from 'fast-deep-equal/react.js'
import { type ComponentType, type HTMLAttributes, type Ref, useEffect, useLayoutEffect, useState } from 'react'
import { Rect, Size } from 'spase'

import { Each } from '../control/Each.js'
import { useRefList } from '../hooks/useRefList.js'
import { asComponentDict } from '../utils/asComponentDict.js'
import { asStyleDict } from '../utils/asStyleDict.js'
import { styles } from '../utils/styles.js'
import { Collection } from './Collection.js'
import { type Dropdown } from './Dropdown.js'
import { Styled } from './Styled.js'

/**
 * A collection of selectable items laid out in sections in an accordion. Items
 * are generated based on the provided `ItemComponent` while each section header
 * is optionally provided by `HeaderComponent` or generated automatically.
 *
 * @exports Accordion.Header Component for each section header.
 * @exports Accordion.ExpandIcon Component for the expand icon of each section.
 * @exports Accordion.CollapseIcon Component for the collapse icon of each
 * @exports Accordion.Section Component for each section.
 * @exports Accordion.Item Component for each item in each section.
 */
export function Accordion<I, S extends Accordion.SectionProps<I> = Accordion.SectionProps<I>>({
  ref,
  style,
  children,
  expandedSectionIndices: externalExpandedSectionIndices,
  HeaderComponent,
  ItemComponent,
  orientation = 'vertical',
  sectionPadding = 0,
  sections,
  selection: externalSelection,
  selectionMode = 'single',
  shouldAutoCollapse = false,
  onActivateAt,
  onCollapseSectionAt,
  onDeselectAt,
  onExpandedSectionsChange,
  onExpandSectionAt,
  onHeaderCustomEvent,
  onItemCustomEvent,
  onSelectAt,
  onSelectionChange,
  ...props
}: Accordion.Props<I, S>) {
  const unnormalizedSelection = sanitizeSelection(externalSelection ?? {}, sections)
  const selection = normalizeSelection(unnormalizedSelection, selectionMode)
  const expandedSectionIndices = sanitizeExpandedSectionIndices(externalExpandedSectionIndices ?? [], sections)
  const fixedStyles = getFixedStyles({ orientation })
  const [headerRefs, setHeaderRefAt] = useRefList<HTMLDivElement>()
  const [headerSizes, setHeaderSizes] = useState<Size.Size[]>([])
  const numSections = sections.length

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
  }, [numSections])

  const isSelectedAt = (itemIndex: number, sectionIndex: number) => (selection[sectionIndex]?.indexOf(itemIndex) ?? -1) >= 0

  const isSectionExpandedAt = (sectionIndex: number) => expandedSectionIndices.indexOf(sectionIndex) >= 0

  const toggleSectionAt = (sectionIndex: number) => {
    let transform: (val: number[]) => number[]

    if (isSectionExpandedAt(sectionIndex)) {
      transform = val => val.filter(t => t !== sectionIndex)
    } else if (shouldAutoCollapse) {
      transform = _ => [sectionIndex]
    } else {
      transform = val => [...val.filter(t => t !== sectionIndex), sectionIndex]
    }

    handleExpandedSectionsChange(expandedSectionIndices, transform(expandedSectionIndices))
  }

  const handleSelectAt = (itemIndex: number, sectionIndex: number) => {
    if (isSelectedAt(itemIndex, sectionIndex)) return

    let transform: (val: Accordion.Selection) => Accordion.Selection

    switch (selectionMode) {
      case 'multiple':
        transform = val => ({
          ...val,
          [sectionIndex]: sortIndices([...(val[sectionIndex] ?? []).filter(t => t !== itemIndex), itemIndex]),
        })
        break
      case 'single':
        transform = _ => ({
          [sectionIndex]: [itemIndex],
        })
        break
      default:
        return
    }

    const newValue = transform(selection)

    handleSelectionChange(selection, newValue)
  }

  const handleDeselectAt = (itemIndex: number, sectionIndex: number) => {
    if (!isSelectedAt(itemIndex, sectionIndex)) return

    const transform = (val: Accordion.Selection) => ({
      ...val,
      [sectionIndex]: (val[sectionIndex] ?? []).filter(t => t !== itemIndex),
    })

    const newValue = transform(selection)

    handleSelectionChange(selection, newValue)
  }

  const handleExpandedSectionsChange = (oldValue: number[] | undefined, newValue: number[]) => {
    if (isDeepEqual(oldValue, newValue)) return

    const collapsed = oldValue?.filter(t => newValue.indexOf(t) === -1) ?? []
    const expanded = newValue.filter(t => oldValue?.indexOf(t) === -1)

    collapsed.forEach(t => onCollapseSectionAt?.(t))
    expanded.forEach(t => onExpandSectionAt?.(t))

    onExpandedSectionsChange?.(newValue)
  }

  const handleSelectionChange = (oldValue: Accordion.Selection | undefined, newValue: Accordion.Selection) => {
    if (isDeepEqual(oldValue, newValue)) return

    let allDeselected: number[][] = []
    let allSelected: number[][] = []

    for (let i = 0; i < numSections; i++) {
      const oldSection = oldValue?.[i] ?? []
      const newSection = newValue[i] ?? []
      const deselected = oldSection.filter(t => newSection.indexOf(t) === -1)
      const selected = newSection.filter(t => oldSection?.indexOf(t) === -1)

      allDeselected = [...allDeselected, ...deselected.map(t => [t, i])]
      allSelected = [...allSelected, ...selected.map(t => [t, i])]
    }

    allDeselected.forEach(t => onDeselectAt?.(t[0], t[1]))
    allSelected.forEach(t => onSelectAt?.(t[0], t[1]))

    onSelectionChange?.(newValue)
  }

  useEffect(() => {
    handleSelectionChange(unnormalizedSelection, selection)
  }, [selectionMode])

  const components = asComponentDict(children, {
    collapseIcon: Accordion.CollapseIcon,
    expandIcon: Accordion.ExpandIcon,
    header: Accordion.Header,
    item: Accordion.Item,
    section: Accordion.Section,
  })

  return (
    <div
      ref={ref}
      style={styles(style, fixedStyles.root)}
      {...props}
    >
      <Each in={sections}>
        {(section, sectionIndex) => {
          const { collectionPadding = 0, itemLength = 50, itemPadding = 0, items = [], layout = 'list', maxVisible = -1, numSegments = 1, isSelectionTogglable } = section
          const allVisible = layout === 'list' ? items.length : Math.ceil(items.length / numSegments)
          const numVisible = maxVisible < 0 ? allVisible : Math.min(allVisible, maxVisible)
          const maxLength = itemLength * numVisible + itemPadding * (numVisible - 1)
          const isCollapsed = !isSectionExpandedAt(sectionIndex)
          const headerSize = headerSizes[sectionIndex] ?? Size.zero
          const sectionWidth = isCollapsed ? headerSize.width : maxLength + headerSize.width + collectionPadding
          const sectionHeight = isCollapsed ? headerSize.height : maxLength + headerSize.height + collectionPadding

          return (
            <Styled
              style={styles(fixedStyles.section, orientation === 'vertical' ? {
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
              element={components.section ?? <Accordion.Section/>}
            >
              <div
                ref={setHeaderRefAt(sectionIndex)}
                style={styles(fixedStyles.headerContainer)}
              >
                {HeaderComponent ? (
                  <HeaderComponent
                    className={clsx({ collapsed: isCollapsed, expanded: !isCollapsed })}
                    style={styles(fixedStyles.header)}
                    aria-expanded={!isCollapsed}
                    index={sectionIndex}
                    role='button'
                    section={section}
                    isCollapsed={isCollapsed}
                    onClick={() => toggleSectionAt(sectionIndex)}
                    onCustomEvent={(name, info) => onHeaderCustomEvent?.(sectionIndex, name, info)}
                  />
                ) : (
                  <Styled
                    className={clsx({ collapsed: isCollapsed, expanded: !isCollapsed })}
                    style={styles(fixedStyles.header)}
                    aria-expanded={!isCollapsed}
                    element={components.header ?? <Accordion.Header/>}
                    role='button'
                    onClick={() => toggleSectionAt(sectionIndex)}
                  >
                    <span dangerouslySetInnerHTML={{ __html: section.label }}/>
                    {components.expandIcon && (
                      <Styled
                        className={clsx({ collapsed: isCollapsed, expanded: !isCollapsed })}
                        style={styles(isCollapsed ? fixedStyles.collapseIcon : fixedStyles.expandIcon)}
                        element={isCollapsed ? (components.collapseIcon ?? components.expandIcon) : components.expandIcon}
                      />
                    )}
                  </Styled>
                )}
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
                  className={clsx({ collapsed: isCollapsed, expanded: !isCollapsed })}
                  style={styles(orientation === 'vertical' ? { width: '100%' } : { height: '100%' })}
                  ItemComponent={ItemComponent}
                  itemLength={itemLength}
                  itemPadding={itemPadding}
                  items={items}
                  layout={layout}
                  numSegments={numSegments}
                  orientation={orientation}
                  selection={selection[sectionIndex] ?? []}
                  selectionMode={selectionMode}
                  isSelectionTogglable={isSelectionTogglable}
                  onActivateAt={itemIndex => onActivateAt?.(itemIndex, sectionIndex)}
                  onCustomEvent={(itemIndex, name, info) => onItemCustomEvent?.(itemIndex, sectionIndex, name, info)}
                  onDeselectAt={itemIndex => handleDeselectAt(itemIndex, sectionIndex)}
                  onSelectAt={itemIndex => handleSelectAt(itemIndex, sectionIndex)}
                >
                  {!ItemComponent && (components.item ?? <Accordion.Item/>)}
                </Collection>
              </div>
            </Styled>
          )
        }}
      </Each>
    </div>
  )
}

export namespace Accordion {
  /**
   * Component for each section header of an {@link Accordion}.
   */
  export const Header = ({ children, ...props }: Dropdown.ToggleProps & HTMLAttributes<HTMLButtonElement>) => (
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
   * Component for each section in an {@link Accordion}.
   */
  export const Section = ({ children, ...props }: HTMLAttributes<HTMLDivElement>) => (
    <div {...props}>{children}</div>
  )

  /**
   * Component for each item of each section of an {@link Accordion}.
   */
  export const Item = Collection.Item

  /**
   * Type describing the current item selection of {@link Accordion}, composed
   * of a dictionary whose key corresponds the section index and value
   * corresponds to an array of selected item indices. If the selection mode of
   * the {@link Accordion} is `single`, only one key will be present and one
   * index in the array value.
   */
  export type Selection = Record<number, number[]>

  /**
   * Type describing the data of each section in {@link Accordion}.
   */
  export type SectionProps<T> = {
    /**
     * Padding (in pixels) between the section header and the internal
     * collection.
     */
    collectionPadding?: number

    /**
     * Label for the section header, rendered as raw HTML via
     * `dangerouslySetInnerHTML`. IMPORTANT: Sanitizing this value if needed.
     */
    label: string

    /**
     * Maximum number of visible rows (if section orientation is `vertical`) or
     * columns (if section orientation is `horizontal`). If number of rows
     * exceeds the number of visible, a scrollbar will be put in place.
     */
    maxVisible?: number
  } & Pick<Collection.Props<T>, 'isSelectionTogglable' | 'itemLength' | 'itemPadding' | 'items' | 'layout' | 'numSegments'>

  /**
   * Type describing the props of each `ItemComponent` provided to
   * {@link Accordion}.
   */
  export type ItemProps<T> = Collection.ItemProps<T>

  /**
   * Type describing the props of each `HeaderComponent` provided to
   * {@link Accordion}.
   */
  export type HeaderProps<I, S extends SectionProps<I> = SectionProps<I>> = {
    /**
     * The index of the corresponding section.
     */
    index: number

    /**
     * Indicates whether the corresponding section is collapsed.
     */
    isCollapsed: boolean

    /**
     * Data provided to the corresponding section.
     */
    section: S

    /**
     * Handler invoked to dispatch a custom event.
     *
     * @param name User-defined name of the custom event.
     * @param info Optional user-defined info of the custom event.
     */
    onCustomEvent?: (name: string, info?: any) => void
  } & HTMLAttributes<HTMLElement>

  /**
   * Type describing the props of {@link Accordion}.
   */
  export type Props<I, S extends SectionProps<I> = SectionProps<I>> = {
    /**
     * Ref to the root element.
     */
    ref?: Ref<HTMLDivElement>

    /**
     * Specifies if expanded sections should automatically collapse upon
     * expanding another section.
     */
    shouldAutoCollapse?: boolean

    /**
     * Indices of sections that are expanded. If specified, the component will
     * not manage expansion states.
     */
    expandedSectionIndices?: number[]

    /**
     * Orientation of this component.
     *
     * @see {@link CollectionOrientation}
     */
    orientation?: Collection.Orientation

    /**
     * Padding (in pixels) between each section.
     */
    sectionPadding?: number

    /**
     * Data provided to each section.
     */
    sections: S[]

    /**
     * Indices of selected items per section.
     *
     * @see {@link AccordionSelection}
     */
    selection?: Selection

    /**
     * Selection mode of each section.
     *
     * @see {@link CollectionSelectionMode}
     */
    selectionMode?: Collection.SelectionMode

    /**
     * Handler invoked when an item is activated in a section. The order of
     * handlers invoked when any selection changes take place is:
     *   1. `onActivateAt`
     *   2. `onDeselectAt`
     *   3. `onSelectAt`
     *   4. `onSelectionChange`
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
     * Handler invoked when an item is deselected in a section. The order of
     * handlers invoked when any selection changes take place is:
     *   1. `onActivateAt`
     *   2. `onDeselectAt`
     *   3. `onSelectAt`
     *   4. `onSelectionChange`
     *
     * @param itemIndex Item index.
     * @param sectionIndex Section index.
     */
    onDeselectAt?: (itemIndex: number, sectionIndex: number) => void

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
     * Handler invoked when a custom event is dispatched from a section header.
     *
     * @param sectionIndex Index of the section which the header belongs.
     * @param eventName User-defined name of the dispatched event.
     * @param eventInfo Optional user-defined info of the dispatched event.
     */
    onHeaderCustomEvent?: (sectionIndex: number, eventName: string, eventInfo?: any) => void

    /**
     * Handler invoked when a custom event is dispatched from an item.
     *
     * @param itemIndex Item index.
     * @param sectionIndex Section index.
     * @param eventName User-defined name of the dispatched event.
     * @param eventInfo Optional user-defined info of the dispatched event.
     */
    onItemCustomEvent?: (itemIndex: number, sectionIndex: number, eventName: string, eventInfo?: any) => void

    /**
     * Handler invoked when an item is selected in a section. The order of
     * handlers invoked when any selection changes take place is:
     *   1. `onActivateAt`
     *   2. `onDeselectAt`
     *   3. `onSelectAt`
     *   4. `onSelectionChange`
     *
     * @param itemIndex Item index.
     * @param sectionIndex Section index.
     */
    onSelectAt?: (itemIndex: number, sectionIndex: number) => void

    /**
     * Handler invoked when selected items have changed. The order of handlers
     * invoked when any selection changes take place is:
     *   1. `onActivateAt`
     *   2. `onDeselectAt`
     *   3. `onSelectAt`
     *   4. `onSelectionChange`
     *
     * @param selectedIndices Dictionary of indices of selected items per
     *                        section.
     */
    onSelectionChange?: (selection: Selection) => void

    /**
     * Component type for generating section headers inside the component. When
     * absent, one will be generated automatically.
     */
    HeaderComponent?: ComponentType<HeaderProps<I, S>>

    /**
     * Component type for generating items for each section.
     */
    ItemComponent?: ComponentType<ItemProps<I>>
  } & HTMLAttributes<HTMLDivElement>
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

function isSectionIndexOutOfRange<T>(sectionIndex: number, sections: Accordion.SectionProps<T>[]) {
  if (sectionIndex >= sections.length) return true
  if (sectionIndex < 0) return true

  return false
}

function isItemIndexOutOfRange<T>(itemIndex: number, sectionIndex: number, sections: Accordion.SectionProps<T>[]) {
  if (isSectionIndexOutOfRange(sectionIndex, sections)) return true

  const items = sections[sectionIndex].items ?? []

  if (itemIndex >= items.length) return true
  if (itemIndex < 0) return true

  return false
}

function sanitizeExpandedSectionIndices<T>(sectionIndices: number[], sections: Accordion.SectionProps<T>[]) {
  return sortIndices(sectionIndices).filter(t => !isSectionIndexOutOfRange(t, sections))
}

function sanitizeSelection<T>(selection: Accordion.Selection, sections: Accordion.SectionProps<T>[]) {
  const newValue: Accordion.Selection = {}

  for (const sectionIndex in sections) {
    if (!Object.hasOwn(sections, sectionIndex)) continue

    const indices = sortIndices([...selection[sectionIndex] ?? []])

    newValue[Number(sectionIndex)] = sortIndices(indices).filter(t => !isItemIndexOutOfRange(t, Number(sectionIndex), sections))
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
  Accordion.Header.displayName = 'Accordion.Header'
  Accordion.ExpandIcon.displayName = 'Accordion.ExpandIcon'
  Accordion.CollapseIcon.displayName = 'Accordion.CollapseIcon';
  (Accordion.Item as any).displayName = 'Accordion.Item'
}

// #endregion
