import { useEffect, useState } from 'react'

export function useNow(): Date {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    let midnightTimeout: number

    const scheduleNextMidnight = () => {
      const currentTime = new Date()
      const nextMidnight = new Date(currentTime)
      nextMidnight.setHours(24, 0, 0, 0)

      midnightTimeout = window.setTimeout(() => {
        setNow(new Date())
        scheduleNextMidnight()
      }, nextMidnight.getTime() - currentTime.getTime())
    }

    const refreshNow = () => {
      window.clearTimeout(midnightTimeout)
      setNow(new Date())
      scheduleNextMidnight()
    }

    scheduleNextMidnight()
    document.addEventListener('visibilitychange', refreshNow)

    return () => {
      window.clearTimeout(midnightTimeout)
      document.removeEventListener('visibilitychange', refreshNow)
    }
  }, [])

  return now
}
