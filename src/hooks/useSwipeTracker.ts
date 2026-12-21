import { useCallback, useMemo, useRef } from 'react'

import { useLatest } from './useLatest.js'

/**
 * Default minimum release velocity (in px/ms) for a gesture to register as a
 * swipe.
 */
const DEFAULT_VELOCITY_THRESHOLD = 0.4

/**
 * Default time window (in ms) of samples used to compute the release velocity.
 */
const DEFAULT_SAMPLE_WINDOW = 100

/**
 * Type describing the options of {@link useSwipeTracker}.
 */
export type UseSwipeTrackerOptions = {
  /**
   * Minimum release velocity (in px/ms) along the swipe axis for the gesture to
   * register as a swipe.
   *
   * @default 0.4
   */
  velocityThreshold?: number

  /**
   * Time window (in ms) of samples used to compute the release velocity. Also
   * the maximum time between the last sample and the release for the gesture to
   * register as a swipe, so a pointer held stationary before release does not
   * swipe.
   *
   * @default 100
   */
  sampleWindow?: number
}

/**
 * Type describing the output of {@link useSwipeTracker}.
 */
export type UseSwipeTrackerOutput = {
  /**
   * Records a pointer position sample, discarding samples older than the
   * window.
   *
   * @param position The pointer position (in px) along the swipe axis.
   */
  add: (position: number) => void

  /**
   * Discards all samples.
   */
  clear: () => void

  /**
   * Computes the release velocity from the recorded samples, then discards
   * them.
   *
   * @returns Whether the gesture registers as a swipe, and the release
   *          velocity (in px/ms) along the swipe axis.
   */
  release: () => { velocity: number; isSwipe: boolean }

  /**
   * Discards all samples and records a new starting sample.
   *
   * @param position The pointer position (in px) along the swipe axis.
   */
  reset: (position: number) => void
}

/**
 * Hook for detecting swipes by sampling pointer positions along one axis and
 * computing the velocity on release.
 *
 * @param options See {@link UseSwipeTrackerOptions}.
 *
 * @returns See {@link UseSwipeTrackerOutput}.
 */
export function useSwipeTracker({
  sampleWindow = DEFAULT_SAMPLE_WINDOW,
  velocityThreshold = DEFAULT_VELOCITY_THRESHOLD,
}: UseSwipeTrackerOptions = {}): UseSwipeTrackerOutput {
  const samplesRef = useRef<{ p: number; t: number }[]>([])
  const velocityThresholdRef = useLatest(velocityThreshold)
  const sampleWindowRef = useLatest(sampleWindow)

  const add = useCallback((position: number) => {
    const samples = samplesRef.current
    const now = performance.now()

    samples.push({ p: position, t: now })

    while (samples.length > 0 && now - samples[0].t > sampleWindowRef.current) {
      samples.shift()
    }
  }, [sampleWindowRef])

  const clear = useCallback(() => {
    samplesRef.current = []
  }, [])

  const release = useCallback(() => {
    const samples = samplesRef.current
    const now = performance.now()
    let velocity = 0

    if (samples.length >= 2) {
      const first = samples[0]
      const last = samples[samples.length - 1]
      const span = last.t - first.t

      if (span > 0) {
        velocity = (last.p - first.p) / span
      }
    }

    const sinceLast = samples.length > 0 ? now - samples[samples.length - 1].t : Infinity
    const isSwipe = sinceLast <= sampleWindowRef.current && Math.abs(velocity) > velocityThresholdRef.current

    samplesRef.current = []

    return { velocity, isSwipe }
  }, [sampleWindowRef, velocityThresholdRef])

  const reset = useCallback((position: number) => {
    samplesRef.current = [{ p: position, t: performance.now() }]
  }, [])

  return useMemo(() => ({
    add,
    clear,
    release,
    reset,
  }), [add, clear, release, reset])
}
