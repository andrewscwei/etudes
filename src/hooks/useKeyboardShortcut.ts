import { type RefCallback, useCallback, useEffect } from 'react'

import { useLatest } from './useLatest.js'

type DigitKey = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9'

type LetterKey =
  | 'a' | 'b' | 'c' | 'd' | 'e' | 'f' | 'g' | 'h' | 'i' | 'j' | 'k' | 'l' | 'm'
  | 'n' | 'o' | 'p' | 'q' | 'r' | 's' | 't' | 'u' | 'v' | 'w' | 'x' | 'y' | 'z'

type PunctuationKey =
  | '_' | '-' | ',' | ';' | ':' | '!' | '?' | '.' | '"' | '(' | ')'
  | '[' | ']' | '{' | '}' | '@' | '*' | '/' | '\\' | '&' | '#' | '%'
  | '`' | '^' | '+' | '<' | '=' | '>' | '|' | '~' | '$' | "'"

type FunctionKey =
  | 'f1' | 'f10' | 'f11' | 'f12' | 'f2' | 'f3' | 'f4' | 'f5' | 'f6' | 'f7' | 'f8' | 'f9'

type ModifierKey = 'alt' | 'altgraph' | 'capslock' | 'control' | 'meta' | 'numlock' | 'scrolllock' | 'shift'

type NavigationKey = 'arrowdown' | 'arrowleft' | 'arrowright' | 'arrowup' | 'end' | 'home' | 'pagedown' | 'pageup'

type EditingKey = 'backspace' | 'delete' | 'enter' | 'insert' | 'space' | 'tab'

type UIKey = 'contextmenu' | 'escape' | 'pause' | 'printscreen'

type MediaKey =
  | 'audiovolumedown' | 'audiovolumemute' | 'audiovolumeup'
  | 'mediaplaypause' | 'mediastop' | 'mediatracknext' | 'mediatrackprevious'

/**
 * Type representing the keys that can be used in a keyboard shortcut.
 */
export type KeyboardKey =
  | DigitKey
  | EditingKey
  | FunctionKey
  | LetterKey
  | MediaKey
  | ModifierKey
  | NavigationKey
  | PunctuationKey
  | UIKey

/**
 * Type representing a keyboard shortcut, which can be a single key or a
 * sequence of keys.
 */
export type KeyboardShortcut = KeyboardKey | KeyboardKey[]

/**
 * Type describing the options of {@link useKeyboardShortcut}.
 */
export type UseKeyboardShortcutOptions = {
  /**
   * Specifies whether to use event capturing.
   *
   * @default false
   */
  capture?: boolean

  /**
   * Specifies whether the shortcut ignores the auto-repeated key events fired
   * while the key is held down.
   *
   * @default true
   */
  ignoresRepeat?: boolean

  /**
   * Specifies whether the keyboard shortcut is enabled.
   *
   * @default true
   */
  isEnabled?: boolean

  /**
   * Specifies whether to prevent the default action for the keyboard event.
   *
   * @default true
   */
  preventsDefault?: boolean

  /**
   * Specifies whether the shortcut is ignored while a text `input`, `textarea`,
   * `select` or `contenteditable` element has focus.
   *
   * Defaults to `true` for shortcuts the focused element would otherwise
   * consume (i.e. alphanumeric, punctuations, editing and navigation keys
   * unless paired with `control`, `meta` or `alt`), `false` otherwise.
   */
  shouldYieldToTextInput?: boolean

  /**
   * Specifies whether to stop propagation of the keyboard event. Only takes
   * effect when `target` is `'element'` or `capture` is `true`, as the window
   * is the last stop of the bubbling phase.
   *
   * @default true
   */
  stopsPropagation?: boolean

  /**
   * Where to listen for the shortcut: `'window'` listens everywhere,
   * `'element'` only on the element the returned ref is attached to.
   *
   * @default 'window'
   */
  target?: 'element' | 'window'
}

const IME_COMPOSITION_KEY_CODE = 229

const NON_TEXT_INPUT_TYPES = new Set(['button', 'checkbox', 'color', 'file', 'image', 'radio', 'range', 'reset', 'submit'])

const KEY_DELIMITER = '\u0000'

/**
 * A hook that listens for a keyboard shortcut on the window and triggers an
 * action.
 *
 * @param shortcut The key or keys that make up the keyboard shortcut.
 * @param action The action to trigger when the key is pressed.
 * @param options See {@link UseKeyboardShortcutOptions}.
 */
export function useKeyboardShortcut(
  shortcut: KeyboardShortcut,
  action: () => void,
  options?: { target?: 'window' } & UseKeyboardShortcutOptions,
): void

/**
 * A hook that listens for a keyboard shortcut on an element and triggers an
 * action.
 *
 * @param shortcut The key or keys that make up the keyboard shortcut.
 * @param action The action to trigger when the key is pressed.
 * @param options See {@link UseKeyboardShortcutOptions}.
 *
 * @returns A callback ref to attach to the element.
 */
export function useKeyboardShortcut<T extends HTMLElement = HTMLElement>(
  shortcut: KeyboardShortcut,
  action: () => void,
  options: { target: 'element' } & UseKeyboardShortcutOptions,
): RefCallback<T>

export function useKeyboardShortcut<T extends HTMLElement = HTMLElement>(
  shortcut: KeyboardShortcut,
  action: () => void,
  {
    capture = false,
    ignoresRepeat = true,
    preventsDefault = true,
    stopsPropagation = true,
    target = 'window',
    isEnabled = true,
    shouldYieldToTextInput,
  }: UseKeyboardShortcutOptions = {},
): RefCallback<T> | void {
  const actionRef = useLatest(action)

  const keyList = Array.isArray(shortcut) ? shortcut : [shortcut]
  const shortcutId = [...new Set(keyList.map(k => k.toLowerCase()))].sort().join(KEY_DELIMITER)

  const listen = useCallback((eventTarget: HTMLElement | Window) => {
    if (!isEnabled || !shortcutId) return

    const requiredKeys = shortcutId.split(KEY_DELIMITER)
    const yieldsToTextInput = shouldYieldToTextInput ?? isTextInputShortcut(requiredKeys)

    const listener = (event: KeyboardEvent) => {
      if (event.isComposing || event.keyCode === IME_COMPOSITION_KEY_CODE) return
      if (ignoresRepeat && event.repeat) return
      if (yieldsToTextInput && isTextInputElement(event.target)) return

      const matches = (key: string, ignoresShift: boolean) => {
        const pressed = new Set<string>([key])

        if (event.ctrlKey) pressed.add('control')
        if (event.metaKey) pressed.add('meta')
        if (event.altKey) pressed.add('alt')
        if (event.shiftKey && !ignoresShift) pressed.add('shift')

        const required = ignoresShift ? requiredKeys.filter(k => k !== 'shift') : requiredKeys

        return required.length === pressed.size && required.every(k => pressed.has(k))
      }

      const layoutKey = getKeyByEvent(event)
      const physicalKey = getKeyByCode(event.code)

      // Shift is implied by non-letter characters (i.e. Shift+/ yields '?'), so
      // it is ignored for those keys on both sides of the comparison. The
      // physical key is also tried so that ['shift', '/'] matches Shift+/.
      const ignoresShift = layoutKey.length === 1 && !/^[a-z]$/.test(layoutKey)

      if (!matches(layoutKey, ignoresShift) && !(physicalKey && matches(physicalKey, false))) return

      if (preventsDefault) event.preventDefault()
      if (stopsPropagation) event.stopPropagation()

      actionRef.current?.()
    }

    eventTarget.addEventListener('keydown', listener as EventListener, { capture })

    return () => {
      eventTarget.removeEventListener('keydown', listener as EventListener, { capture })
    }
  }, [actionRef, capture, ignoresRepeat, isEnabled, preventsDefault, shortcutId, shouldYieldToTextInput, stopsPropagation])

  const elementRef = useCallback((element: null | T) => {
    if (!element || target !== 'element') return

    return listen(element)
  }, [listen, target])

  useEffect(() => {
    if (target !== 'window') return

    return listen(window)
  }, [listen, target])

  if (target === 'element') {
    return elementRef
  }
}

// #region Utilities

function isTextInputElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  if (target.isContentEditable) return true
  if (target instanceof HTMLSelectElement) return true
  if (target instanceof HTMLTextAreaElement) return !target.readOnly
  if (target instanceof HTMLInputElement) return !target.readOnly && !NON_TEXT_INPUT_TYPES.has(target.type)

  return false
}

function isTextInputShortcut(keys: string[]): boolean {
  const modifiers = new Set(['alt', 'control', 'meta'])
  if (keys.some(k => modifiers.has(k))) return false

  const nonTextKeys = new Set([
    'altgraph',
    'capslock',
    'numlock',
    'scrolllock',
    'shift',
    'contextmenu',
    'escape',
    'pause',
    'printscreen',
    'f1',
    'f2',
    'f3',
    'f4',
    'f5',
    'f6',
    'f7',
    'f8',
    'f9',
    'f10',
    'f11',
    'f12',
    'audiovolumedown',
    'audiovolumemute',
    'audiovolumeup',
    'mediaplaypause',
    'mediastop',
    'mediatracknext',
    'mediatrackprevious',
  ])

  return keys.some(k => !nonTextKeys.has(k))
}

function getKeyByEvent(event: KeyboardEvent): string {
  const aliases: Record<string, string> = {
    ' ': 'space',
    'apps': 'contextmenu',
    'del': 'delete',
    'down': 'arrowdown',
    'esc': 'escape',
    'left': 'arrowleft',
    'os': 'meta',
    'right': 'arrowright',
    'spacebar': 'space',
    'up': 'arrowup',
    'win': 'meta',
  }

  const raw = event.key.toLowerCase()
  const key = aliases[raw] ?? raw

  // Option+key on macOS produces composed characters (e.g. 'ß') or dead keys,
  // so fall back to the physical key.
  if (event.altKey && (key === 'dead' || (key.length === 1 && !/^[\x20-\x7E]$/.test(key)))) {
    return getKeyByCode(event.code) ?? key
  }

  return key
}

function getKeyByCode(code: string): string | undefined {
  const map: Record<string, string> = {
    Backquote: '`',
    Backslash: '\\',
    BracketLeft: '[',
    BracketRight: ']',
    Comma: ',',
    Equal: '=',
    Minus: '-',
    Period: '.',
    Quote: "'",
    Semicolon: ';',
    Slash: '/',
    Space: 'space',
  }

  if (/^Key[A-Z]$/.test(code)) return code.slice(3).toLowerCase()
  if (/^Digit[0-9]$/.test(code)) return code.slice(5)

  return map[code]
}

// #endregion
