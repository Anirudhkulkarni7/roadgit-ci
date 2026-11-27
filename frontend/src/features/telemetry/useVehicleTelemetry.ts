import { useEffect, useState } from 'react'
import { fetchSummary, fetchVehicles, isObservation } from './api'
import type { FleetSummary, VehicleObservation } from './api'

type Fleet = Map<string, VehicleObservation>
type RequestState = 'loading' | 'ok' | 'error'
type StreamState = 'connecting' | 'ready' | 'reconnecting'

function putLatest(fleet: Fleet, observation: VehicleObservation) {
  const previous = fleet.get(observation.asset_id)
  if (!previous || Date.parse(observation.observed_at) >= Date.parse(previous.observed_at)) {
    fleet.set(observation.asset_id, observation)
  }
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
    let snapshotRequest: AbortController | undefined
    let pendingUpdates: Fleet | undefined
    let needsSnapshot = true
    let fetchingSummary = false
    let source: EventSource
    let retryTimer: number | undefined

    async function refreshVehicles() {
      snapshotRequest?.abort()
      const request = new AbortController()
      snapshotRequest = request
      // This snapshot replaces the previous backend session. Retain events arriving during the GET.
      const updates: Fleet = new Map()
      pendingUpdates = updates
      try {
        const observations = await fetchVehicles(request.signal)
        if (request.signal.aborted) return
        const next: Fleet = new Map()
        observations.forEach(item => putLatest(next, item))
        updates.forEach(item => putLatest(next, item))
        setFleet(next)
        setSnapshotState('ok')
        needsSnapshot = false
      } catch {
        if (!request.signal.aborted) {
          needsSnapshot = true
          setSnapshotState('error')
        }
      } finally {
        if (snapshotRequest === request) {
          snapshotRequest = undefined
          pendingUpdates = undefined
        }
      }
    }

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

    function onObservation(event: MessageEvent<string>) {
      let value: unknown
      try { value = JSON.parse(event.data) } catch { value = null }
      if (!isObservation(value)) {
        needsSnapshot = true
        setSnapshotState('error')
        return
      }
      if (pendingUpdates) putLatest(pendingUpdates, value)
      setFleet(current => {
        const next = new Map(current)
        putLatest(next, value)
        return next
      })
    }

    function onReady() {
      setStreamState('ready')
      setSnapshotState('loading')
      void refreshVehicles()
    }

    function onError() {
      setStreamState('reconnecting')
      // EventSource retries dropped streams itself. A rejected HTTP handshake can close it permanently.
      if (source.readyState === EventSource.CLOSED) {
        closeSource()
        retryTimer = window.setTimeout(openSource, 3000)
      }
    }

    function openSource() {
      source = new EventSource('/api/events')
      source.addEventListener('observation', onObservation)
      source.addEventListener('ready', onReady)
      source.addEventListener('error', onError)
    }

    function closeSource() {
      source.removeEventListener('observation', onObservation)
      source.removeEventListener('ready', onReady)
      source.removeEventListener('error', onError)
      source.close()
    }

    openSource()
    void refreshVehicles()
    void refreshSummary()
    const poll = window.setInterval(() => {
      setNow(Date.now())
      void refreshSummary()
      if (needsSnapshot && !snapshotRequest) void refreshVehicles()
    }, 5000)

    return () => {
      clearInterval(poll)
      clearTimeout(retryTimer)
      lifetime.abort()
      snapshotRequest?.abort()
      closeSource()
    }
  }, [])

  const vehicles = Array.from(fleet.values()).sort((a, b) => a.asset_id.localeCompare(b.asset_id))
  return { vehicles, summary, snapshotState, summaryState, streamState, now }
}
