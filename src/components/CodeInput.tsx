import { type ChangeEvent, type ClipboardEvent, type HTMLAttributes, type HTMLInputAutoCompleteAttribute, type KeyboardEvent, type Ref, useEffect, useRef } from 'react'

import { Repeat } from '../control/Repeat.js'
import { useLatest } from '../hooks/useLatest.js'
import { asComponentDict } from '../utils/asComponentDict.js'
import { asStyleDict } from '../utils/asStyleDict.js'
import { styles } from '../utils/styles.js'
import { Styled } from './Styled.js'

/**
 * A component for entering codes, such as verification codes or PINs, through
 * multiple input fields, one per character.
 *
 * ```tsx
 * <CodeInput>
 *   <CodeInput.Field/> // Field template, rendered `size` times
 * </CodeInput>
 * ```
 *
 * @exports CodeInput.Field Component for each field.
 */
export function CodeInput({
  ref,
  style,
  autoComplete = 'one-time-code',
  autoFocus = false,
  children,
  inputMode = 'numeric',
  placeholder,
  size,
  value,
  isDisabled = false,
  isRequired = true,
  onChange,
  ...props
}: CodeInput.Props) {
  const components = asComponentDict(children, {
    field: CodeInput.Field,
  })

  const fieldRefs = useRef<HTMLInputElement[]>([])

  const fields = normalizeFields(value, size)

  const focusOn = (idx: number) => {
    if (idx < 0) {
      fieldRefs.current[0]?.focus()
    } else if (idx >= size) {
      fieldRefs.current[size - 1]?.focus()
    } else {
      fieldRefs.current[idx]?.focus()
    }
  }

  const handleChange = (idx: number) => {
    return (e: ChangeEvent<HTMLInputElement>) => {
      const curr = fields[idx]
      const input = trimEdgeChar(e.target.value, curr)
      const newValue = insertFields(fields.slice(), input.split('').slice(0, size), idx)

      onChange(newValue)

      const nextIndex = Math.min(idx + input.length, size - 1)

      focusOn(nextIndex)
    }
  }

  const handleKeyDown = (idx: number) => {
    return (e: KeyboardEvent<HTMLInputElement>) => {
      switch (e.key) {
        case 'ArrowLeft': {
          e.preventDefault()
          focusOn(idx - 1)
          break
        }
        case 'ArrowRight': {
          e.preventDefault()
          focusOn(idx + 1)
          break
        }
        case 'Backspace': {
          e.preventDefault()

          if (fields[idx]) {
            const newValue = fields.slice()
            newValue[idx] = ''

            onChange(newValue)
            focusOn(idx - 1)
          } else {
            focusOn(idx - 1)
          }

          break
        }
        default:
          break
      }
    }
  }

  const handlePaste = (idx: number) => {
    return (e: ClipboardEvent<HTMLInputElement>) => {
      e.preventDefault()

      const input = e.clipboardData.getData('text').trim()
      const newValue = insertFields(fields.slice(), input.split('').slice(0, size), idx)

      onChange(newValue)

      const nextIndex = Math.min(idx + input.length, size - 1)

      focusOn(nextIndex)
    }
  }

  const firstEmptyFieldIndexRef = useLatest(fields.indexOf(''))

  useEffect(() => {
    if (!autoFocus) return

    const index = firstEmptyFieldIndexRef.current
    if (index === -1) return

    fieldRefs.current[index]?.focus()
  }, [autoFocus, firstEmptyFieldIndexRef])

  const fixedStyles = getFixedStyles()

  return (
    <div
      {...props}
      ref={ref}
      style={styles(style, fixedStyles.root)}
    >
      <Repeat count={size}>
        {i => (
          <Styled
            {...isDisabled ? { 'aria-disabled': true } : {}}
            ref={(el: HTMLInputElement) => (fieldRefs.current[i] = el)}
            style={styles(fixedStyles.field)}
            aria-required={isRequired}
            autoComplete={autoComplete}
            disabled={isDisabled}
            element={components.field ?? <CodeInput.Field/>}
            inputMode={inputMode}
            placeholder={placeholder}
            required={isRequired}
            value={fields[i]}
            onChange={handleChange(i)}
            onKeyDown={handleKeyDown(i)}
            onPaste={handlePaste(i)}
          />
        )}
      </Repeat>
    </div>
  )
}

export namespace CodeInput {
  /**
   * Type describing the properties of {@link CodeInput}.
   */
  export type Props = {
    /**
     * Reference to the root element.
     */
    ref?: Ref<HTMLDivElement>

    /**
     * Specifies the autocomplete behavior for the code input.
     *
     * @default 'one-time-code'
     */
    autoComplete?: HTMLInputAutoCompleteAttribute

    /**
     * Specifies if the first empty field should be focused on mount.
     *
     * @default false
     */
    autoFocus?: boolean

    /**
     * Specifies the input mode for each field.
     *
     * @default 'numeric'
     */
    inputMode?: 'numeric' | 'text'

    /**
     * Specifies if each field in the code input is disabled.
     *
     * @default false
     */
    isDisabled?: boolean

    /**
     * Specifies if each field in the code input is required.
     *
     * @default true
     */
    isRequired?: boolean

    /**
     * Placeholder text for each field.
     */
    placeholder?: string

    /*
     * The number of input fields.
     */
    size: number

    /**
     * The current value.
     */
    value: string[]

    /**
     * Handler invoked when the value changes.
     *
     * @param newValue The new value.
     */
    onChange: (newValue: string[]) => void
  } & Omit<HTMLAttributes<HTMLDivElement>, 'onChange'>

  /**
   * Component for the each field in a {@link CodeInput}.
   */
  export const Field = ({ ...props }: HTMLAttributes<HTMLInputElement>) => (
    <input
      {...props}
      autoCapitalize='off'
      autoCorrect='off'
      type='text'
    />
  )
}

// #region Styles

function getFixedStyles() {
  return asStyleDict({
    field: {
      caretColor: 'transparent',
      flex: '1',
      minWidth: '0',
    },
    root: {
      alignItems: 'stretch',
      display: 'flex',
      justifyContent: 'stretch',
    },
  })
}

// #endregion

// #region Utilities

function normalizeFields(value: string[], size: number) {
  const out = value.slice(0, size)

  while (out.length < size) {
    out.push('')
  }

  return out
}

function insertFields(source: string[], target: string[], start: number = 0) {
  let writeIdx = start
  let readIdx = 0

  while (readIdx < target.length && writeIdx < source.length) {
    source[writeIdx] = target[readIdx]
    writeIdx++
    readIdx++
  }

  while (readIdx < target.length) {
    source.shift()
    source.push(target[readIdx])
    readIdx++
  }

  return source
}

function trimEdgeChar(str: string, char: string) {
  if (char === '') {
    return str
  }

  if (str.startsWith(char)) {
    return str.slice(char.length)
  }

  if (str.endsWith(char)) {
    return str.slice(0, -char.length)
  }

  return str
}

// #endregion

// #region Development

if (process.env.NODE_ENV === 'development') {
  CodeInput.displayName = 'CodeInput'
  CodeInput.Field.displayName = 'CodeInput.Field'
}

// #endregion
