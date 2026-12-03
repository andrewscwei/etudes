import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { useClickOutside, type UseClickOutsideOptions } from './useClickOutside.js'

describe('useClickOutside', () => {
  afterEach(() => {
    cleanup()
  })

  it('triggers when clicking outside the target', () => {
    const handler = vi.fn()
    const { outside } = setup(handler)

    pointerDownClick(outside)

    expect(handler).toHaveBeenCalledOnce()
  })

  it('does not trigger when clicking the target itself', () => {
    const handler = vi.fn()
    const { target } = setup(handler)

    pointerDownClick(target)

    expect(handler).not.toHaveBeenCalled()
  })

  it('does not trigger when clicking a child of the target', () => {
    const handler = vi.fn()
    const { child } = setup(handler)

    pointerDownClick(child)

    expect(handler).not.toHaveBeenCalled()
  })

  it('does not trigger when isEnabled is false', () => {
    const handler = vi.fn()
    const { outside } = setup(handler, { isEnabled: false })

    pointerDownClick(outside)

    expect(handler).not.toHaveBeenCalled()
  })

  it('starts triggering once isEnabled becomes true', () => {
    const handler = vi.fn()
    const { outside, rerender } = setup(handler, { isEnabled: false })

    rerender({ isEnabled: true })
    pointerDownClick(outside)

    expect(handler).toHaveBeenCalledOnce()
  })

  it('calls the latest handler', () => {
    const first = vi.fn()
    const second = vi.fn()
    const { outside, rerender } = setup(first)

    rerender({}, second)
    pointerDownClick(outside)

    expect(first).not.toHaveBeenCalled()
    expect(second).toHaveBeenCalledOnce()
  })

  it('removes the listeners on unmount', () => {
    const handler = vi.fn()
    const { outside, unmount } = setup(handler)

    unmount()
    pointerDownClick(outside)

    expect(handler).not.toHaveBeenCalled()
  })

  it('does not trigger when pointer down is inside and click is outside', () => {
    const handler = vi.fn()
    const { outside, target } = setup(handler)

    target.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }))
    outside.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))

    expect(handler).not.toHaveBeenCalled()
  })

  it('does not trigger when pointer down is outside and click is inside', () => {
    const handler = vi.fn()
    const { outside, target } = setup(handler)

    outside.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }))
    target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))

    expect(handler).not.toHaveBeenCalled()
  })

  it('triggers when right clicking outside the target', () => {
    const handler = vi.fn()
    const { outside } = setup(handler)

    pointerDownContextMenu(outside)

    expect(handler).toHaveBeenCalledOnce()
  })

  it('does not trigger when right clicking the target itself', () => {
    const handler = vi.fn()
    const { target } = setup(handler)

    pointerDownContextMenu(target)

    expect(handler).not.toHaveBeenCalled()
  })

  it('prevents the default context menu when right clicking outside the target', () => {
    const handler = vi.fn()
    const { outside } = setup(handler)

    outside.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }))
    const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true })
    outside.dispatchEvent(event)

    expect(event.defaultPrevented).toBe(true)
  })

  it('does not trigger when pointer down is inside and right click is outside', () => {
    const handler = vi.fn()
    const { outside, target } = setup(handler)

    target.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }))
    outside.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }))

    expect(handler).not.toHaveBeenCalled()
  })
})

function Fixture({ handler, options }: { options?: UseClickOutsideOptions; handler: () => void }) {
  const ref = useClickOutside<HTMLDivElement>(handler, options)

  return (
    <>
      <div ref={ref} data-testid='target'>
        <span data-testid='child'/>
      </div>
      <button data-testid='outside'/>
    </>
  )
}

function setup(handler: () => void, options?: UseClickOutsideOptions) {
  const { unmount, getByTestId, rerender } = render(<Fixture handler={handler} options={options}/>)

  return {
    child: getByTestId('child'),
    outside: getByTestId('outside'),
    target: getByTestId('target'),
    unmount,
    rerender: (nextOptions?: UseClickOutsideOptions, nextHandler = handler) => rerender(<Fixture handler={nextHandler} options={nextOptions}/>),
  }
}

function pointerDownClick(el: Element) {
  el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }))
  el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
}

function pointerDownContextMenu(el: Element) {
  el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }))
  el.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }))
}
