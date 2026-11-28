import { useEffect, useState } from 'react'
import { fetchSummary } from './api.ts'
import type { FleetSummary, VehicleObservation } from './api.ts'
import { startVehicleStream } from './vehicleStream.ts'
import type { RequestState, StreamState } from './vehicleStream.ts'

type Fleet = Map<string, VehicleObservation>
export const staleAfterMs = 60_000

export function feedStatus(feed: ReturnType<typeof useVehicleTelemetry>) {
  const { summary, summaryState, snapshotState, streamState, vehicles, now } = feed
  if (summaryState === 'error') return snapshotState === 'error' ? 'API unavailable' : 'Summary unavailable'
  if (summary && !summary.kafka.connected) return 'Kafka disconnected'
  if (snapshotState === 'error') return 'Vehicle data unavailable'
  if (vehicles.length && vehicles.every(v => now - Date.parse(v.observed_at) >= staleAfterMs)) return 'Stale telemetry'
  if (streamState === 'polling') return 'Polling vehicle snapshots'
  if (streamState === 'reconnecting') return 'Stream reconnecting'
  if (!summary || snapshotState === 'loading' || streamState === 'connecting') return 'Connecting'
  if (!vehicles.length) return 'Awaiting observations'
  return streamState === 'live' ? 'Live' : 'Connecting'
}

export function useVehicleTelemetry() {
  const [fleet, setFleet] = useState<Fleet>(() => new Map())
  const [summary, setSummary] = useState<FleetSummary | null>(null)
  const [snapshotState, setSnapshotState] = useState<RequestState>('loading')
  const [summaryState, setSummaryState] = useState<RequestState>('loading')
  const [streamState, setStreamState] = useState<StreamState>('connecting')
  const [now, setNow] = useState(Date.now)

  useEffect(() => {
    const lifetime = new AbortController()
    const stream = startVehicleStream(setFleet, setSnapshotState, setStreamState)
    let fetchingSummary = false

    async function refreshSummary() {
      if (fetchingSummary) return
      fetchingSummary = true
      try {
        const next = await fetchSummary(lifetime.signal)
        if (lifetime.signal.aborted) return
        setSummary(next)
        setSummaryState('ok')
      } catch {
        if (!lifetime.signal.aborted) setSummaryState('error')
      } finally {
        fetchingSummary = false
      }
    }

    void refreshSummary()
    const poll = window.setInterval(() => {
      setNow(Date.now())
      void refreshSummary()
      stream.tick()
    }, 5000)

    return () => {
      clearInterval(poll)
      lifetime.abort()
      stream.close()
    }
  }, [])

  const vehicles = Array.from(fleet.values()).sort((a, b) => a.asset_id.localeCompare(b.asset_id))
  return { vehicles, summary, snapshotState, summaryState, streamState, now }
}
