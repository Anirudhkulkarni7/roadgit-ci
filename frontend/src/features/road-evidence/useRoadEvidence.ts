import { useEffect, useState } from 'react'
import { fetchRoadEvidence } from './api'
import type { EvidenceResponse } from './api'

export function useRoadEvidence(roadId: string): EvidenceResponse | { status: 'loading' } {
  const [latest, setLatest] = useState<{ roadId: string; response: EvidenceResponse }>()

  useEffect(() => {
    const controller = new AbortController()
    let pending = false
    async function refresh() {
      if (pending) return
      pending = true
      try {
        const response = await fetchRoadEvidence(roadId, controller.signal)
        if (!controller.signal.aborted) setLatest({ roadId, response })
      } catch {
        if (!controller.signal.aborted) setLatest({ roadId, response: { status: 'unavailable' } })
      } finally {
        pending = false
      }
    }
    void refresh()
    const timer = window.setInterval(refresh, 5000)
    return () => {
      window.clearInterval(timer)
      controller.abort()
    }
  }, [roadId])

  return latest?.roadId === roadId ? latest.response : { status: 'loading' }
}
