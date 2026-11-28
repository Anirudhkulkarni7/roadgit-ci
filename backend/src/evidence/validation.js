const text = value => typeof value === 'string' && value.trim().length > 0;
const nonnegative = value => Number.isFinite(value) && value >= 0;
const positiveCount = value => Number.isSafeInteger(value) && value > 0;

function validSource(source) {
  return source?.topic === 'fleetguard-labs_surface-readings' &&
    Number.isSafeInteger(source.partition) && source.partition >= 0 &&
    typeof source.offset === 'string' && /^\d+$/.test(source.offset);
}

function validMetrics(metrics) {
  return positiveCount(metrics?.sample_count) && positiveCount(metrics.simulated_vehicle_count) &&
    nonnegative(metrics.mean_vibration_rms_g) && nonnegative(metrics.min_vibration_rms_g) &&
    nonnegative(metrics.max_vibration_rms_g);
}

function validCorrelation(event) {
  if (!Object.hasOwn(event, 'run_id') && !Object.hasOwn(event, 'repair_pr_id')) return true;
  if (event.road_id !== 'RD-012' || typeof event.run_id !== 'string' ||
      !/^[a-zA-Z0-9_-]{1,80}$/.test(event.run_id) || !positiveCount(event.repair_pr_id)) return false;
  if (event.event_type === 'road_assessment') {
    return event.assessment_id === event.road_id + ':' + event.phase + ':run:' + event.run_id;
  }
  return event.event_type === 'road_ci_verification' &&
    event.verification_id === event.road_id + ':verification:run:' + event.run_id;
}

function isEvidence(event) {
  if (event?.schema_version !== '1.0' || !text(event.road_id) ||
      !text(event.processed_at) || !Number.isFinite(Date.parse(event.processed_at)) ||
      event.evidence_source !== 'synthetic_hackathon_demo' || event.evidence_quality !== 'synthetic_only' ||
      !nonnegative(event.thresholds?.elevatedBeforeG) || !nonnegative(event.thresholds.lowAfterG) ||
      !nonnegative(event.thresholds.minimumReductionPct) || !validCorrelation(event)) return false;

  if (event.event_type === 'road_assessment') {
    return text(event.assessment_id) && ['before', 'after'].includes(event.phase) &&
      ['elevated_vibration_in_demo', 'low_vibration_in_demo'].includes(event.assessment_status) &&
      event.physical_pothole_confirmed === false && validMetrics(event.metrics) && validSource(event.source);
  }
  if (event.event_type === 'road_ci_verification') {
    return text(event.verification_id) && ['passed', 'failed', 'insufficient_evidence'].includes(event.verification_result) &&
      validMetrics(event.before) && validMetrics(event.after) &&
      // JSON.stringify emits null for a non-finite reduction when the baseline is zero.
      (Number.isFinite(event.reduction_percent) || (event.reduction_percent === null && event.before.mean_vibration_rms_g === 0)) &&
      event.physical_repair_verified === false && text(event.note) &&
      validSource(event.input_sources?.before) && validSource(event.input_sources?.after);
  }
  return false;
}

function parseEvidence(bytes) {
  if (!Buffer.isBuffer(bytes) && typeof bytes !== 'string') return null;
  try {
    const event = JSON.parse(bytes.toString());
    return isEvidence(event) ? event : null;
  } catch {
    return null;
  }
}

module.exports = { isEvidence, parseEvidence };
