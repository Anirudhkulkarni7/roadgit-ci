import { useEffect, useRef } from 'react'

// The first response establishes what was already on record when this view opened.
export function useEvidenceReveal(scope: string, loaded: boolean, eventId?: string) {
  const element = useRef<HTMLElement>(null)
  const previous = useRef<{ scope: string; eventId?: string } | null>(null)
  useEffect(() => {
    if (!loaded) return
    const last = previous.current
    if (last?.scope === scope && !eventId) return
    previous.current = { scope, eventId }
    if (last?.scope !== scope || !eventId || eventId === last.eventId ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const pulse = element.current?.animate([
      { boxShadow: 'inset 0 0 0 2px #ad9affb0' },
      { boxShadow: 'inset 0 0 0 0 transparent' },
    ], { duration: 800, easing: 'ease-out' })
    return () => pulse?.cancel()
  }, [scope, loaded, eventId])
  return element
}
