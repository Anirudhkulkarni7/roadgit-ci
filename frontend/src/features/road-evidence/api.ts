interface Metrics {
  sample_count: number
  simulated_vehicle_count: number
  mean_vibration_rms_g: number
  min_vibration_rms_g: number
  max_vibration_rms_g: number
}

export interface SourceOffset { topic: string; partition: number; offset: string }

interface EvidenceEvent {
  schema_version: '1.0'
  road_id: string
  evidence_source: 'synthetic_hackathon_demo'
  evidence_quality: 'synthetic_only'
  processed_at: string
  thresholds: { elevatedBeforeG: number; lowAfterG: number; minimumReductionPct: number }
}

export interface Assessment extends EvidenceEvent {
  event_type: 'road_assessment'
  assessment_id: string
  phase: 'before' | 'after'
  assessment_status: 'elevated_vibration_in_demo' | 'low_vibration_in_demo'
  physical_pothole_confirmed: false
  metrics: Metrics
  source: SourceOffset
}

export interface Verification extends EvidenceEvent {
  event_type: 'road_ci_verification'
  verification_id: string
  verification_result: 'passed' | 'failed' | 'insufficient_evidence'
  reduction_percent: number | null
  before: Metrics
  after: Metrics
  physical_repair_verified: false
  note: string
  input_sources: { before: SourceOffset; after: SourceOffset }
}

export interface RoadEvidence {
  road_id: string
  before: Assessment | null
  after: Assessment | null
  verification: Verification | null
}

interface ConsumerStatus { state: string; connected: boolean; error: string | null }

export type EvidenceResponse =
  | { status: 'ready'; road: RoadEvidence; kafka: ConsumerStatus }
  | { status: 'missing'; kafka: ConsumerStatus }
  | { status: 'unavailable'; kafka?: ConsumerStatus }

const record = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null
const text = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0
const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const nonnegative = (v: unknown) => finite(v) && v >= 0
const count = (v: unknown) => finite(v) && Number.isSafeInteger(v) && v > 0

function isKafka(v: unknown): v is ConsumerStatus {
  return record(v) && text(v.state) && typeof v.connected === 'boolean' && (v.error === null || text(v.error))
}

function isSource(v: unknown): v is SourceOffset {
  return record(v) && text(v.topic) && nonnegative(v.partition) && Number.isSafeInteger(v.partition) &&
    text(v.offset) && /^\d+$/.test(v.offset)
}

function isMetrics(v: unknown): v is Metrics {
  return record(v) && count(v.sample_count) && count(v.simulated_vehicle_count) &&
    nonnegative(v.mean_vibration_rms_g) && nonnegative(v.min_vibration_rms_g) && nonnegative(v.max_vibration_rms_g)
}

function isEvent(v: unknown, roadId: string): v is EvidenceEvent & Record<string, unknown> {
  return record(v) && v.road_id === roadId && v.schema_version === '1.0' &&
    v.evidence_source === 'synthetic_hackathon_demo' && v.evidence_quality === 'synthetic_only' &&
    text(v.processed_at) && Number.isFinite(Date.parse(v.processed_at)) && record(v.thresholds) &&
    nonnegative(v.thresholds.elevatedBeforeG) && nonnegative(v.thresholds.lowAfterG) && nonnegative(v.thresholds.minimumReductionPct)
}

function isAssessment(v: unknown, roadId: string, phase: Assessment['phase']): v is Assessment {
  return isEvent(v, roadId) && v.event_type === 'road_assessment' && v.phase === phase && text(v.assessment_id) &&
    (v.assessment_status === 'elevated_vibration_in_demo' || v.assessment_status === 'low_vibration_in_demo') &&
    v.physical_pothole_confirmed === false && isMetrics(v.metrics) && isSource(v.source)
}

function isVerification(v: unknown, roadId: string): v is Verification {
  return isEvent(v, roadId) && v.event_type === 'road_ci_verification' && text(v.verification_id) &&
    (v.verification_result === 'passed' || v.verification_result === 'failed' || v.verification_result === 'insufficient_evidence') &&
    isMetrics(v.before) && isMetrics(v.after) && (finite(v.reduction_percent) || v.reduction_percent === null) &&
    v.physical_repair_verified === false && text(v.note) && record(v.input_sources) &&
    isSource(v.input_sources.before) && isSource(v.input_sources.after)
}

function isRoad(v: unknown, roadId: string): v is RoadEvidence {
  return record(v) && v.road_id === roadId && (v.before === null || isAssessment(v.before, roadId, 'before')) &&
    (v.after === null || isAssessment(v.after, roadId, 'after')) &&
    (v.verification === null || isVerification(v.verification, roadId))
}

export async function fetchRoadEvidence(roadId: string, signal: AbortSignal): Promise<EvidenceResponse> {
  const response = await fetch('/api/road-evidence/' + encodeURIComponent(roadId), {
    signal: AbortSignal.any([signal, AbortSignal.timeout(5000)]), cache: 'no-store',
  })
  const data: unknown = await response.json()
  if (!record(data) || !isKafka(data.kafka)) return { status: 'unavailable' }
  const kafka = data.kafka
  if (response.status === 404 && data.road_id === roadId) return { status: 'missing', kafka }
  if (response.ok && isRoad(data.road, roadId)) return { status: 'ready', road: data.road, kafka }
  return { status: 'unavailable', kafka }
}
