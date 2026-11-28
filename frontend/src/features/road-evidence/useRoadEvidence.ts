import { useEffect, useState } from 'react'
import { fetchRoadEvidence } from './api'
import type { EvidenceResponse } from './api'

export function useRoadEvidence(roadId?: string): EvidenceResponse | { status: 'loading' } {
  const [latest, setLatest] = useState<{ roadId: string; response: EvidenceResponse }>()

  useEffect(() => {
    if (!roadId) return
    const controller = new AbortController()
    let pending = false
    async function refresh(id: string) {
      if (pending) return
      pending = true
      try {
        const response = await fetchRoadEvidence(id, controller.signal)
        if (!controller.signal.aborted) setLatest({ roadId: id, response })
      } catch {
        if (!controller.signal.aborted) setLatest({ roadId: id, response: { status: 'unavailable' } })
      } finally {
        pending = false
      }
    }
    void refresh(roadId)
    const timer = window.setInterval(() => void refresh(roadId), 5000)
    return () => {
      window.clearInterval(timer)
      controller.abort()
    }
  }, [roadId])

  return latest && latest.roadId === roadId ? latest.response : { status: 'loading' }
}
