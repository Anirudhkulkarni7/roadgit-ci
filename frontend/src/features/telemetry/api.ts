export interface VehicleObservation {
  schema_version: '1.0'
  event_type: 'vehicle_observation'
  observation_id: string
  asset_id: string
  observed_at: string
  processed_at: string
  location: { latitude: number; longitude: number; accuracy_m: number | null }
  speed_kmh: number
  evidence_status: 'telemetry_only'
  road_surface_condition: 'unknown'
  pothole_detected: false
  source: { topic: string; partition: number; offset: string }
}

export interface FleetSummary {
  total_processed: number
  latest_event_time: string | null
  active_vehicle_count: number
  kafka: { state: string; connected: boolean; error: string | null }
}

const record = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null
const text = (v: unknown): v is string => typeof v === 'string' && v.trim() !== ''
const timestamp = (v: unknown) => text(v) && Number.isFinite(Date.parse(v))
const number = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const count = (v: unknown) => number(v) && Number.isSafeInteger(v) && v >= 0

export function isObservation(v: unknown): v is VehicleObservation {
  if (!record(v) || !record(v.location) || !record(v.source)) return false
  const { latitude, longitude, accuracy_m } = v.location
  return v.schema_version === '1.0' && v.event_type === 'vehicle_observation' &&
    text(v.observation_id) && text(v.asset_id) && timestamp(v.observed_at) && timestamp(v.processed_at) &&
    number(latitude) && Math.abs(latitude) <= 90 && number(longitude) && Math.abs(longitude) <= 180 &&
    (accuracy_m === null || (number(accuracy_m) && accuracy_m >= 0)) && number(v.speed_kmh) && v.speed_kmh >= 0 &&
    v.evidence_status === 'telemetry_only' && v.road_surface_condition === 'unknown' && v.pothole_detected === false &&
    text(v.source.topic) && count(v.source.partition) && text(v.source.offset) && /^\d+$/.test(v.source.offset)
}

async function readJson(path: string, signal: AbortSignal): Promise<unknown> {
  const response = await fetch(path, {
    cache: 'no-store',
    signal: AbortSignal.any([signal, AbortSignal.timeout(8000)]),
  })
  if (!response.ok) throw new Error('Telemetry request failed')
  return response.json()
}

export async function fetchVehicles(signal: AbortSignal): Promise<VehicleObservation[]> {
  const data = await readJson('/api/vehicles', signal)
  if (!Array.isArray(data) || !data.every(isObservation)) throw new Error('Invalid vehicle snapshot')
  return data
}

function isSummary(data: unknown): data is FleetSummary {
  return record(data) && count(data.total_processed) && count(data.active_vehicle_count) &&
    (data.latest_event_time === null || timestamp(data.latest_event_time)) && record(data.kafka) &&
    text(data.kafka.state) && typeof data.kafka.connected === 'boolean' &&
    (data.kafka.error === null || text(data.kafka.error))
}

export async function fetchSummary(signal: AbortSignal): Promise<FleetSummary> {
  const data = await readJson('/api/summary', signal)
  if (!isSummary(data)) throw new Error('Invalid fleet summary')
  return data
}
