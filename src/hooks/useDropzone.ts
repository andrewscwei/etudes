import { type RefCallback, useCallback, useState } from 'react'

import { useLatest } from './useLatest.js'

/**
 * Type describing the output of {@link useDropzone}.
 */
export type UseDropzoneOutput<T extends HTMLElement = HTMLElement> = {
  /**
   * Stable callback ref to attach to the element.
   */
  ref: RefCallback<T>

  /**
   * Specifies whether the element is currently being dragged over.
   */
  isDropping: boolean
}

/**
 * Hook for adding drag-and-drop interaction to an element.
 *
 * @param action The handler to call when a file is dropped.
 *
 * @returns See {@link UseDropzoneOutput}.
 */
export function useDropzone<T extends HTMLElement = HTMLElement>(
  action: (file: File) => void,
): UseDropzoneOutput<T> {
  const [isDropping, setIsDropping] = useState(false)

  const actionRef = useLatest(action)

  const ref = useCallback((element: null | T) => {
    if (!element) return

    const dragOverHandler = (event: DragEvent) => {
      event.preventDefault()
      event.stopPropagation()

      setIsDropping(true)
    }

    const dragLeaveHandler = (event: DragEvent) => {
      event.preventDefault()
      event.stopPropagation()

      setIsDropping(false)
    }

    const dropHandler = (event: DragEvent) => {
      event.preventDefault()
      event.stopPropagation()

      setIsDropping(false)

      const file = event.dataTransfer?.files[0]

      if (file) {
        actionRef.current(file)
      }
    }

    element.addEventListener('dragover', dragOverHandler)
    element.addEventListener('dragleave', dragLeaveHandler)
    element.addEventListener('drop', dropHandler)

    return () => {
      element.removeEventListener('dragover', dragOverHandler)
      element.removeEventListener('dragleave', dragLeaveHandler)
      element.removeEventListener('drop', dropHandler)

      setIsDropping(false)
    }
  }, [actionRef])

  return { ref, isDropping }
}
