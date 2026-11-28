import { fetchVehicles, isObservation } from './api.ts'
import type { VehicleObservation } from './api.ts'

type Fleet = Map<string, VehicleObservation>
export type RequestState = 'loading' | 'ok' | 'error'
export type StreamState = 'connecting' | 'ready' | 'live' | 'reconnecting' | 'polling'

const silenceLimitMs = 15_000

function putLatest(fleet: Fleet, observation: VehicleObservation) {
  const previous = fleet.get(observation.asset_id)
  if (previous && (previous.observation_id === observation.observation_id ||
      Date.parse(previous.observed_at) > Date.parse(observation.observed_at))) return false
  fleet.set(observation.asset_id, observation)
  return true
}

export function startVehicleStream(
  setFleet: (fleet: Fleet) => void,
  setSnapshotState: (state: RequestState) => void,
  setStreamState: (state: StreamState) => void,
) {
  const lifetime = new AbortController()
  let fleet: Fleet = new Map()
  let source: EventSource | undefined
  let state: StreamState = 'connecting'
  let lastProgress = Date.now()
  let snapshotFailed = false
  let duringRequest: Fleet | undefined
  // Each ready starts a new backend baseline. Keep its events even if an older GET is still settling.
  let baselineEvents: Fleet | undefined

  function changeState(next: StreamState) {
    state = next
    setStreamState(next)
  }

  async function refreshVehicles() {
    if (duringRequest) return
    const baseline = baselineEvents
    const updates: Fleet = baseline ?? new Map()
    duringRequest = updates
    try {
      const observations = await fetchVehicles(lifetime.signal)
      if (lifetime.signal.aborted || baseline !== baselineEvents) return
      const next: Fleet = new Map()
      for (const item of observations) {
        const previous = fleet.get(item.asset_id)
        const keepPrevious = !baseline && previous && Date.parse(previous.observed_at) > Date.parse(item.observed_at)
        putLatest(next, keepPrevious ? previous : item)
      }
      updates.forEach(item => putLatest(next, item))
      fleet = next
      setFleet(new Map(fleet))
      baselineEvents = undefined
      snapshotFailed = false
      setSnapshotState('ok')
      if (state === 'reconnecting') changeState('polling')
    } catch {
      if (!lifetime.signal.aborted && baseline === baselineEvents) {
        snapshotFailed = true
        setSnapshotState('error')
      }
    } finally {
      duringRequest = undefined
      // A handshake during this GET needs a snapshot requested after that handshake.
      if (!lifetime.signal.aborted && baselineEvents && baselineEvents !== baseline) void refreshVehicles()
    }
  }

  function onObservation(event: MessageEvent<string>) {
    let observation: unknown
    try { observation = JSON.parse(event.data) } catch { observation = null }
    if (!isObservation(observation)) {
      reconnect()
      return
    }
    const updates = baselineEvents ?? duringRequest
    if (updates) putLatest(updates, observation)
    if (putLatest(fleet, observation)) {
      setFleet(new Map(fleet))
      lastProgress = Date.now()
      if (state !== 'live') changeState('live')
    }
  }

  function onReady() {
    if (state === 'connecting') changeState('ready')
    baselineEvents = new Map()
    void refreshVehicles()
  }

  function openSource() {
    lastProgress = Date.now()
    source = new EventSource('/api/events')
    source.addEventListener('observation', onObservation)
    source.addEventListener('ready', onReady)
    source.addEventListener('error', reconnect)
  }

  function closeSource() {
    if (!source) return
    source.removeEventListener('observation', onObservation)
    source.removeEventListener('ready', onReady)
    source.removeEventListener('error', reconnect)
    source.close()
    source = undefined
  }

  function reconnect() {
    closeSource()
    if (state !== 'polling') changeState('reconnecting')
  }

  openSource()
  void refreshVehicles()
  return {
    tick() {
      if (lifetime.signal.aborted) return
      if (source && Date.now() - lastProgress >= silenceLimitMs) reconnect()
      // Let a slow fallback finish before another handshake can invalidate it.
      if (!source && !duringRequest) openSource()
      if (state === 'reconnecting' || state === 'polling' || snapshotFailed) void refreshVehicles()
    },
    close() {
      closeSource()
      lifetime.abort()
    },
  }
}
