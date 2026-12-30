import { type ButtonHTMLAttributes, type HTMLAttributes, type Ref, useState } from 'react'
import { Size } from 'spase'

import { Repeat } from '../control/Repeat.js'
import { asComponentDict } from '../utils/asComponentDict.js'
import { Styled } from './Styled.js'

/**
 * A component that displays a page indicator with one button per page.
 *
 * ```tsx
 * <PageIndicator>
 *   <PageIndicator.Content/>   // List holding all buttons
 *   <PageIndicator.Button/>    // Button template, rendered once per page
 *   <PageIndicator.Indicator/> // Indicator template, inside each button
 * </PageIndicator>
 * ```
 *
 * @exports PageIndicator.DataAttributes Names of the data attributes.
 * @exports PageIndicator.Button Component for each page button.
 * @exports PageIndicator.Content Component for the list holding all buttons.
 * @exports PageIndicator.Indicator Component for the visual indicator inside
 *                                  each button.
 */
export function PageIndicator({
  ref,
  children,
  count,
  gap = 10,
  index,
  indicatorScaleEdge = 0.5,
  indicatorScaleNearEdge = 0.75,
  indicatorSize: { height: indicatorHeight, width: indicatorWidth } = Size.make(8, 8),
  maxVisible,
  orientation = 'horizontal',
  formatIndicatorLabel = defaultFormatIndicatorLabel,
  onChange,
  ...props
}: PageIndicator.Props) {
  if (maxVisible !== undefined && maxVisible < 5) throw new Error('[etudes::PageIndicator] maxVisible must be at least 5')

  const components = asComponentDict(children, {
    button: PageIndicator.Button,
    content: PageIndicator.Content,
    indicator: PageIndicator.Indicator,
  })

  const [prevFirstVisibleIndex, setPrevFirstVisibleIndex] = useState(0)

  const numVisible = Math.min(count, maxVisible ?? count)
  const firstVisibleIndex = resolveFirstVisibleIndex(prevFirstVisibleIndex, index, count, numVisible)

  if (firstVisibleIndex !== prevFirstVisibleIndex) {
    setPrevFirstVisibleIndex(firstVisibleIndex)
  }

  if (count <= 0) return undefined

  const isHorizontal = orientation === 'horizontal'
  const buttonWidth = indicatorWidth + gap
  const buttonHeight = indicatorHeight + gap

  return (
    <div
      {...props}
      ref={ref}
      role='group'
    >
      <div
        style={{
          height: isHorizontal ? `${buttonHeight}px` : `${buttonHeight * numVisible}px`,
          overflowX: isHorizontal ? 'clip' : undefined,
          overflowY: isHorizontal ? undefined : 'clip',
          width: isHorizontal ? `${buttonWidth * numVisible}px` : `${buttonWidth}px`,
        }}
      >
        <Styled
          style={{
            height: isHorizontal ? `${buttonHeight}px` : `${buttonHeight * numVisible}px`,
            position: 'relative',
            transform: isHorizontal ? `translate3d(${-firstVisibleIndex * buttonWidth}px,0,0)` : `translate3d(0,${-firstVisibleIndex * buttonHeight}px,0)`,
            width: isHorizontal ? `${buttonWidth * numVisible}px` : `${buttonWidth}px`,
          }}
          element={components.content ?? <PageIndicator.Content/>}
        >
          <Repeat
            count={count}
            render={idx => {
              const scale = indicatorScale(idx - firstVisibleIndex, firstVisibleIndex, count, numVisible, indicatorScaleEdge, indicatorScaleNearEdge)

              const dataAttributes = {
                [PageIndicator.DataAttributes.active]: idx === index ? '' : undefined,
              }

              return (
                <Styled
                  {...dataAttributes}
                  style={{
                    height: `${buttonHeight}px`,
                    left: isHorizontal ? `${idx * buttonWidth}px` : 0,
                    position: 'absolute',
                    top: isHorizontal ? 0 : `${idx * buttonHeight}px`,
                    width: `${buttonWidth}px`,
                    ...(idx === index || scale === 0) ? { pointerEvents: 'none' } : {},
                  }}
                  aria-current={idx === index ? 'true' : undefined}
                  aria-label={formatIndicatorLabel(idx)}
                  element={components.button ?? <PageIndicator.Button/>}
                  tabIndex={scale === 0 ? -1 : undefined}
                  onClick={() => onChange(idx)}
                >
                  <Styled
                    {...dataAttributes}
                    style={{
                      bottom: 0,
                      height: `${indicatorHeight * scale}px`,
                      left: 0,
                      margin: 'auto',
                      position: 'absolute',
                      right: 0,
                      top: 0,
                      width: `${indicatorWidth * scale}px`,
                    }}
                    element={components.indicator ?? <PageIndicator.Indicator/>}
                  />
                </Styled>
              )
            }}
          />
        </Styled>
      </div>
    </div>
  )
}

export namespace PageIndicator {
  /**
   * Names of the data attributes set by {@link PageIndicator}.
   */
  export const DataAttributes = {
    active: 'data-active',
  } as const

  /**
   * Type describing the props of {@link PageIndicator}.
   */
  export type Props = {
    /**
     * Reference to the root element.
     */
    ref?: Ref<HTMLDivElement>

    /**
     * Total number of indicators.
     */
    count: number

    /**
     * Gap (in pixels) between each indicator. The gap is padded into each
     * button, so the size of the button is indicator size + gap.
     *
     * @default 10
     */
    gap?: number

    /**
     * Index of the currently active indicator.
     */
    index: number

    /**
     * Scale of the indicator when it is at the edge of the visible range.
     *
     * @default 0.5
     */
    indicatorScaleEdge?: number

    /**
     * Scale of the indicator when it is near the edge of the visible range.
     *
     * @default 0.75
     */
    indicatorScaleNearEdge?: number

    /**
     * Size of each indicator.
     *
     * @default Size.make(8, 8)
     */
    indicatorSize?: Size.Size

    /**
     * Maximum number of visible indicators.
     *
     * @default count
     */
    maxVisible?: number

    /**
     * Orientation of the {@link PageIndicator}, either horizontal or vertical.
     *
     * @default 'horizontal'
     */
    orientation?: 'horizontal' | 'vertical'

    /**
     * Function to format the label of each indicator, used for accessibility
     * purposes.
     *
     * @param index The index of the indicator.
     *
     * @returns The formatted label.
     *
     * @default index => `${index + 1}`
     */
    formatIndicatorLabel?: (index: number) => string

    /**
     * Handler invoked when the active indicator changes.
     *
     * @param index The index of the active indicator.
     */
    onChange: (index: number) => void
  } & Omit<HTMLAttributes<HTMLDivElement>, 'onChange'>

  /**
   * Component for the list holding all indicators inside a
   * {@link PageIndicator}.
   */
  export const Content = ({ children, ...props }: HTMLAttributes<HTMLDivElement>) => (
    <div {...props}>{children}</div>
  )

  /**
   * Component for each button inside a {@link PageIndicator}.
   */
  export const Button = ({ ...props }: ButtonHTMLAttributes<HTMLButtonElement>) => (
    <button type='button' {...props}/>
  )

  /**
   * Component for the indicator inside each button of a {@link PageIndicator}.
   */
  export const Indicator = ({ ...props }: HTMLAttributes<HTMLDivElement>) => (
    <div {...props}/>
  )
}

// #region Utilities

function defaultFormatIndicatorLabel(index: number) {
  return `${index + 1}`
}

function resolveFirstVisibleIndex(current: number, index: number, totalCount: number, visibleCount: number) {
  if (totalCount <= visibleCount) return 0

  let start = current

  if (index < start + 2) start = index - 2
  if (index > start + visibleCount - 3) start = index - visibleCount + 3

  return Math.min(Math.max(start, 0), totalCount - visibleCount)
}

function indicatorScale(position: number, firstVisibleIndex: number, totalCount: number, visibleCount: number, edgeScale: number, nearEdgeScale: number) {
  if (position < 0 || position >= visibleCount) return 0

  const hasMoreBefore = firstVisibleIndex > 0
  const hasMoreAfter = firstVisibleIndex + visibleCount < totalCount

  if (hasMoreBefore && position === 0) return edgeScale
  if (hasMoreBefore && position === 1) return nearEdgeScale
  if (hasMoreAfter && position === visibleCount - 1) return edgeScale
  if (hasMoreAfter && position === visibleCount - 2) return nearEdgeScale

  return 1
}

// #endregion

// #region Development

if (process.env.NODE_ENV === 'development') {
  PageIndicator.displayName = 'PageIndicator'
  PageIndicator.Content.displayName = 'PageIndicator.Content'
  PageIndicator.Button.displayName = 'PageIndicator.Button'
  PageIndicator.Indicator.displayName = 'PageIndicator.Indicator'
}

// #endregion
