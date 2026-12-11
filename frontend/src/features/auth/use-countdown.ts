import { useCallback, useEffect, useState } from 'react'

/** Contagem regressiva em segundos; `restart` recomeça do total. */
export function useCountdown(totalSeconds: number) {
  const [endsAt, setEndsAt] = useState<number | null>(null)
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (endsAt === null) return
    const id = setInterval(() => {
      const current = Date.now()
      setNow(current)
      if (current >= endsAt) clearInterval(id)
    }, 250)
    return () => clearInterval(id)
  }, [endsAt])

  const restart = useCallback(() => {
    const current = Date.now()
    setNow(current)
    setEndsAt(current + totalSeconds * 1000)
  }, [totalSeconds])

  const remaining = endsAt === null ? 0 : Math.max(0, Math.ceil((endsAt - now) / 1000))

  return { remaining, restart }
}
