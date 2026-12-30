import { type CSSProperties, type HTMLAttributes, useCallback, useEffect, useRef, useState } from 'react'
import { Point, Rect, Size } from 'spase'

import { measureIntrinsicSize } from '../utils/measureIntrinsicSize.js'
import { setStyles } from '../utils/setStyles.js'
import { styles } from '../utils/styles.js'
import { Slot } from './Slot.js'

/**
 * A component that displays a tooltip when its child element is hovered.
 *
 *   - The child must be a single React element.
 *   - A custom component used as the child must pass `ref` to the DOM element
 *     that the tooltip should target.
 *
 * @example
 * ```tsx
 * <WithTooltip hint='Hello, world!'>
 *   <button>Hover me</button>
 * </WithTooltip>
 * ```
 */
export function WithTooltip({
  className = '',
  style,
  alignment,
  arrowHeight = 6,
  arrowWidth = 12,
  children,
  gap = 4,
  hint,
  maxWidth = 200,
  isTouchEnabled = false,
}: Readonly<WithTooltip.Props>) {
  const [target, setTarget] = useState<HTMLElement | null>(null)
  const targetRef = useRef<HTMLElement>(null)
  const dialogRef = useRef<HTMLElement>(null)
  const arrowRef = useRef<HTMLElement>(null)
  const intersectionObserverRef = useRef<IntersectionObserver>(undefined)
  const abortControllerRef = useRef<AbortController>(undefined)

  const attachTarget = useCallback((element: HTMLElement | null) => {
    targetRef.current = element
    setTarget(element)
  }, [])

  const applyStyle = useCallback(() => {
    const dialog = dialogRef.current
    const arrow = arrowRef.current
    if (!dialog || !arrow || !target) return

    const { origin, scale } = measureFixedSpace(dialog)
    const targetRect = target.getBoundingClientRect()
    const viewportRect = Rect.fromViewport()

    const clientRect = Rect.make({
      height: targetRect.height,
      width: targetRect.width,
      x: targetRect.left,
      y: targetRect.top,
    })

    const anchorRect = Rect.make({
      height: targetRect.height / scale,
      width: targetRect.width / scale,
      x: (targetRect.left - origin.x) / scale,
      y: (targetRect.top - origin.y) / scale,
    })

    const arrowSize = Size.make(arrowWidth, arrowHeight)
    const dialogSize = Size.divide(measureIntrinsicSize(dialog, maxWidth), Size.make(scale, scale))
    const resolvedAlignment = alignment ?? computeAlignment(clientRect, viewportRect)

    setStyles(styles(style, makeDynamicDialogStyle(resolvedAlignment, dialogSize, arrowSize, gap, anchorRect)), { target: dialog })
    setStyles(makeDynamicArrowStyle(resolvedAlignment, dialogSize, arrowSize, anchorRect), { target: arrow })
  }, [alignment, arrowHeight, arrowWidth, gap, maxWidth, style, target])

  const hideTooltip = useCallback(() => {
    intersectionObserverRef.current?.disconnect()
    intersectionObserverRef.current = undefined

    abortControllerRef.current?.abort()
    abortControllerRef.current = undefined

    dialogRef.current?.remove()
  }, [])

  const showTooltip = useCallback(() => {
    const dialog = dialogRef.current
    if (!dialog || !target) return

    intersectionObserverRef.current?.disconnect()
    abortControllerRef.current?.abort()

    const intersectionObserver = new IntersectionObserver(() => applyStyle())
    intersectionObserver.observe(target)
    intersectionObserverRef.current = intersectionObserver

    const abortController = new AbortController()
    const { signal } = abortController
    abortControllerRef.current = abortController

    window.addEventListener('resize', hideTooltip, { signal })
    window.addEventListener('scroll', hideTooltip, { capture: true, passive: true, signal })
    window.addEventListener('pointerdown', event => {
      if (event.target instanceof Node && target.contains(event.target)) return

      hideTooltip()
    }, { capture: true, signal })

    if (!dialog.isConnected) {
      window.document.body.appendChild(dialog)
    }

    applyStyle()
  }, [applyStyle, hideTooltip, target])

  useEffect(() => {
    const { arrow, dialog } = createDialog(className, hint)
    arrowRef.current = arrow
    dialogRef.current = dialog

    return () => {
      hideTooltip()

      arrowRef.current = null
      dialogRef.current = null
    }
  }, [className, hideTooltip, hint])

  // Listeners are attached natively so that the child only needs to pass `ref`.
  useEffect(() => {
    if (!target) return

    const abortController = new AbortController()
    const { signal } = abortController

    target.addEventListener('pointerenter', event => {
      if (event.pointerType === 'touch' && !isTouchEnabled) return

      showTooltip()
    }, { signal })

    target.addEventListener('pointerleave', event => {
      // For touch, `pointerleave` fires as soon as the finger lifts, so a
      // tooltip opened by touch is instead dismissed by pressing outside of the
      // target.
      if (event.pointerType === 'touch') return

      hideTooltip()
    }, { signal })

    return () => abortController.abort()
  }, [hideTooltip, isTouchEnabled, showTooltip, target])

  // Dismiss the tooltip when its target is replaced or removed.
  useEffect(() => hideTooltip, [hideTooltip, target])

  useEffect(() => {
    if (process.env.NODE_ENV !== 'development' || targetRef.current instanceof Element) return

    console.warn('[etudes::WithTooltip] No target element found. The child must be a single element that passes `ref` to a DOM element.')
  }, [])

  return (
    <Slot ref={attachTarget}>
      {children}
    </Slot>
  )
}

export namespace WithTooltip {
  /**
   * Type describing the props of {@link WithTooltip}.
   */
  export type Props = {
    /**
     * Target alignment with respect to the wrapped element, automatically
     * computed if not provided.
     */
    alignment?: Alignment

    /**
     * The height of the arrow.
     *
     * @default 6
     */
    arrowHeight?: number

    /**
     * The width of the arrow.
     *
     * @default 12
     */
    arrowWidth?: number

    /**
     * The hint string to display in the tooltip, rendered as raw HTML via
     * `innerHTML`. IMPORTANT: Sanitize this value if needed.
     */
    hint: string

    /**
     * The gap (in pixels) between the target element and the tooltip.
     *
     * @default 4
     */
    gap?: number

    /**
     * Specifies if the tooltip should be displayed when the target element is
     * touched.
     *
     * @default false
     */
    isTouchEnabled?: boolean

    /**
     * The maximum width (in pixels) of the tooltip.
     *
     * @default 200
     */
    maxWidth?: number
  } & Pick<HTMLAttributes<HTMLElement>, 'children' | 'className' | 'style'>

  /**
   * Type describing the alignment of the tooltip relative to the wrapped
   * element.
   */
  export type Alignment = 'bc' | 'bl' | 'br' | 'cl' | 'cr' | 'tc' | 'tl' | 'tr'
}

// #region Utilities

function createDialog(className: string, content: string): { arrow: HTMLElement; dialog: HTMLElement } {
  const dialog = window.document.createElement('span')
  dialog.className = className
  dialog.innerHTML = content
  dialog.role = 'tooltip'

  setStyles({
    boxSizing: 'border-box',
    height: 'auto',
    margin: '0',
    pointerEvents: 'none',
    position: 'fixed',
    userSelect: 'none',
    zIndex: 100,
  }, { target: dialog })

  const arrow = window.document.createElement('span')

  setStyles({
    background: 'inherit',
    position: 'absolute',
  }, { target: arrow })

  dialog.appendChild(arrow)

  return { arrow, dialog }
}

function measureFixedSpace(dialog: HTMLElement): { origin: Point.Point; scale: number } {
  const probeSize = 100
  const { left, top, transform, width } = dialog.style

  setStyles({
    left: '0',
    top: '0',
    transform: 'none',
    width: `${probeSize}px`,
  }, {
    target: dialog,
  })

  const rect = dialog.getBoundingClientRect()

  setStyles({
    left,
    top,
    transform,
    width,
  }, {
    target: dialog,
  })

  return {
    origin: Point.make({ x: rect.left, y: rect.top }),
    scale: rect.width > 0 ? rect.width / probeSize : 1,
  }
}

function computeAlignment(anchorRect: Rect.Rect, viewportRect: Rect.Rect): WithTooltip.Alignment {
  const spaceAbove = anchorRect.top
  const spaceBelow = viewportRect.height - anchorRect.bottom
  const spaceLeft = anchorRect.left
  const spaceRight = viewportRect.width - anchorRect.right
  const threshold = 1.5

  const h = spaceRight <= 0 || (spaceLeft / spaceRight > threshold)
    ? 'left'
    : spaceLeft <= 0 || (spaceRight / spaceLeft > threshold)
      ? 'right'
      : 'center'

  const v = spaceBelow <= 0 || (spaceAbove / spaceBelow > threshold)
    ? 'top'
    : spaceAbove <= 0 || (spaceBelow / spaceAbove) > threshold
      ? 'bottom'
      : 'center'

  if (h === 'center' && v === 'center') {
    return 'bc'
  } else if (h === 'center') {
    switch (v) {
      case 'top':
        return 'tc'
      default:
        return 'bc'
    }
  } else if (v === 'center') {
    switch (h) {
      case 'left':
        return 'cl'
      default:
        return 'cr'
    }
  } else {
    return v.charAt(0) + h.charAt(0) as WithTooltip.Alignment
  }
}

function makeDynamicDialogStyle(alignment: WithTooltip.Alignment, dialogSize: Size.Size, arrowSize: Size.Size, gap: number, targetRect: Rect.Rect): CSSProperties {
  const width = dialogSize.width
  const shouldRealign = targetRect.width > width
  const centerX = targetRect.left + targetRect.width / 2
  const centerY = targetRect.top + targetRect.height / 2

  const baseStyle = {
    width: `${width}px`,
  }

  switch (alignment) {
    case 'bc': return {
      ...baseStyle,
      left: `${centerX}px`,
      top: `${targetRect.bottom + arrowSize.height + gap}px`,
      transform: 'translateX(-50%)',
    }
    case 'bl': return {
      ...baseStyle,
      left: shouldRealign ? `${centerX}px` : `${targetRect.right}px`,
      top: `${targetRect.bottom + arrowSize.height + gap}px`,
      transform: shouldRealign ? 'translateX(-50%)' : 'translateX(-100%)',
    }
    case 'br': return {
      ...baseStyle,
      left: shouldRealign ? `${centerX}px` : `${targetRect.left}px`,
      top: `${targetRect.bottom + arrowSize.height + gap}px`,
      transform: shouldRealign ? 'translateX(-50%)' : '',
    }
    case 'cl': return {
      ...baseStyle,
      left: `${targetRect.left - arrowSize.height - gap}px`,
      top: `${centerY}px`,
      transform: 'translate(-100%, -50%)',
    }
    case 'cr': return {
      ...baseStyle,
      left: `${targetRect.right + arrowSize.height + gap}px`,
      top: `${centerY}px`,
      transform: 'translateY(-50%)',
    }
    case 'tc': return {
      ...baseStyle,
      left: `${centerX}px`,
      top: `${targetRect.top - arrowSize.height - gap}px`,
      transform: 'translate(-50%, -100%)',
    }
    case 'tl': return {
      ...baseStyle,
      left: shouldRealign ? `${centerX}px` : `${targetRect.right}px`,
      top: `${targetRect.top - arrowSize.height - gap}px`,
      transform: shouldRealign ? 'translate(-50%, -100%)' : 'translate(-100%, -100%)',
    }
    case 'tr': return {
      ...baseStyle,
      left: shouldRealign ? `${centerX}px` : `${targetRect.left}px`,
      top: `${targetRect.top - arrowSize.height - gap}px`,
      transform: shouldRealign ? 'translate(-50%, -100%)' : 'translateY(-100%)',
    }
    default:
      console.error(`[etudes::WithTooltip] Invalid alignment: ${alignment}`)

      return {}
  }
}

function makeDynamicArrowStyle(alignment: WithTooltip.Alignment, dialogSize: Size.Size, arrowSize: Size.Size, targetRect: Rect.Rect): CSSProperties {
  const targetWidth = targetRect.width
  const shouldRealign = targetWidth > dialogSize.width
  const isHorizontal = alignment === 'cl' || alignment === 'cr'
  const normalizedSize = isHorizontal ? Size.rotate(arrowSize) : arrowSize

  const baseStyle = {
    bottom: 'auto',
    height: `${normalizedSize.height}px`,
    left: 'auto',
    right: 'auto',
    top: 'auto',
    width: `${normalizedSize.width}px`,
  }

  switch (alignment) {
    case 'bc': return {
      ...baseStyle,
      clipPath: 'polygon(50% 0,100% 100%,0 100%)',
      left: '50%',
      top: '0',
      transform: 'translate(-50%, -100%)',
    }
    case 'bl': return {
      ...baseStyle,
      clipPath: 'polygon(50% 0,100% 100%,0 100%)',
      left: shouldRealign ? '50%' : '',
      right: shouldRealign ? '' : `${targetWidth - normalizedSize.width / 2 - targetWidth / 2}px`,
      top: '0',
      transform: `translate(${shouldRealign ? '-50%' : '0'}, -100%)`,
    }
    case 'br': return {
      ...baseStyle,
      clipPath: 'polygon(50% 0,100% 100%,0 100%)',
      left: shouldRealign ? '50%' : `${targetWidth - normalizedSize.width / 2 - targetWidth / 2}px`,
      top: '0',
      transform: `translate(${shouldRealign ? '-50%' : '0'}, -100%)`,
    }
    case 'cl': return {
      ...baseStyle,
      clipPath: 'polygon(0 0,100% 50%,0 100%)',
      right: '0',
      top: '50%',
      transform: 'translate(100%, -50%)',
    }
    case 'cr': return {
      ...baseStyle,
      clipPath: 'polygon(100% 0,0 50%,100% 100%)',
      left: '0',
      top: '50%',
      transform: 'translate(-100%, -50%)',
    }
    case 'tc': return {
      ...baseStyle,
      bottom: 0,
      clipPath: 'polygon(50% 100%, 100% 0, 0 0)',
      left: '50%',
      transform: 'translate(-50%, 100%)',
    }
    case 'tl': return {
      ...baseStyle,
      bottom: 0,
      clipPath: 'polygon(50% 100%, 100% 0, 0 0)',
      left: shouldRealign ? '50%' : '',
      right: shouldRealign ? '' : `${targetWidth - normalizedSize.width / 2 - targetWidth / 2}px`,
      transform: `translate(${shouldRealign ? '-50%' : '0'}, 100%)`,
    }
    case 'tr': return {
      ...baseStyle,
      bottom: 0,
      clipPath: 'polygon(50% 100%, 100% 0, 0 0)',
      left: shouldRealign ? '50%' : `${targetWidth - normalizedSize.width / 2 - targetWidth / 2}px`,
      transform: `translate(${shouldRealign ? '-50%' : '0'}, 100%)`,
    }
    default:
      console.error(`[etudes::WithTooltip] Invalid alignment: ${alignment}`)

      return {}
  }
}

// #endregion

// #region Development

if (process.env.NODE_ENV === 'development') {
  WithTooltip.displayName = 'WithTooltip'
}

// #endregion
