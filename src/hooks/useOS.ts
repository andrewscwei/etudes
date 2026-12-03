import { useMemo } from 'react'

/**
 * Type describing the operating system.
 */
export type OS = 'android' | 'ios' | 'linux' | 'macos' | 'unknown' | 'windows'

/**
 * Hook for detecting the operating system of the user.
 *
 * @returns The detected operating system.
 */
export function useOS(): OS {
  const userAgent = navigator.userAgent || navigator.vendor || (window as any).opera

  return useMemo(() => detectOS(userAgent), [userAgent])
}

// #region Utilities

function detectOS(userAgent: string): OS {
  if (/android/i.test(userAgent)) return 'android'
  if (/iPad|iPhone|iPod/.test(userAgent) && !(window as any).MSStream) return 'ios'
  if (/win/i.test(userAgent)) return 'windows'
  if (/mac/i.test(userAgent)) return 'macos'
  if (/linux/i.test(userAgent)) return 'linux'

  return 'unknown'
}

// #endregion
