import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useNow } from './useNow'

afterEach(() => {
  vi.useRealTimers()
})

describe('useNow', () => {
  it('updates at local midnight and schedules the next day', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2024, 0, 1, 23, 59, 59))

    const { result, unmount } = renderHook(() => useNow())

    expect(result.current).toEqual(new Date(2024, 0, 1, 23, 59, 59))

    act(() => {
      vi.advanceTimersByTime(1000)
    })

    expect(result.current).toEqual(new Date(2024, 0, 2, 0, 0, 0))

    act(() => {
      vi.advanceTimersByTime(24 * 60 * 60 * 1000)
    })

    expect(result.current).toEqual(new Date(2024, 0, 3, 0, 0, 0))
    unmount()
  })

  it('refreshes the current time when visibility changes', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2024, 0, 1, 12))

    const { result, unmount } = renderHook(() => useNow())
    vi.setSystemTime(new Date(2024, 0, 2, 9))

    act(() => {
      document.dispatchEvent(new Event('visibilitychange'))
    })

    expect(result.current).toEqual(new Date(2024, 0, 2, 9))
    unmount()
  })
})
