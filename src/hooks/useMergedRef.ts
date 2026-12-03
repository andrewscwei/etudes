import { type Ref, type RefCallback, useMemo } from 'react'

import { mergeRefs } from '../utils/mergeRefs.js'

/**
 * Hook for merging multiple refs into a single callback ref.
 *
 * @param refs The refs to merge.
 *
 * @returns A callback ref that forwards the node to every given ref.
 */
export function useMergedRef<T>(...refs: (Ref<T> | undefined)[]): RefCallback<T> {
  'use no memo'

  // eslint-disable-next-line react-hooks/exhaustive-deps, react-hooks/use-memo
  return useMemo(() => mergeRefs(...refs), refs)
}
