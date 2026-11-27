const nonempty = (value) => typeof value === 'string' && value.trim().length > 0;
const timestamp = (value) => nonempty(value) && Number.isFinite(Date.parse(value));
const inRange = (value, min, max) => Number.isFinite(value) && value >= min && value <= max;

function isObservation(value) {
  if (!value || value.schema_version !== '1.0' || value.event_type !== 'vehicle_observation') {
    return false;
  }
  const { location, source } = value;
  return nonempty(value.observation_id) && nonempty(value.asset_id) &&
    timestamp(value.observed_at) && timestamp(value.processed_at) &&
    inRange(location?.latitude, -90, 90) && inRange(location?.longitude, -180, 180) &&
    (location.accuracy_m === null || inRange(location.accuracy_m, 0, Infinity)) &&
    inRange(value.speed_kmh, 0, Infinity) &&
    value.evidence_status === 'telemetry_only' && value.road_surface_condition === 'unknown' &&
    value.pothole_detected === false && nonempty(source?.topic) &&
    Number.isSafeInteger(source.partition) && source.partition >= 0 &&
    typeof source.offset === 'string' && /^\d+$/.test(source.offset);
}

function parseObservation(bytes) {
  if (!Buffer.isBuffer(bytes) && typeof bytes !== 'string') return null;
  try {
    const value = JSON.parse(bytes.toString());
    return isObservation(value) ? value : null;
  } catch {
    return null;
  }
}

module.exports = { isObservation, parseObservation };
