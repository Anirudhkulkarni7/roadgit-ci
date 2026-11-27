const test = require('node:test');
const assert = require('node:assert/strict');
const { parseObservation, isObservation } = require('../src/observations/validation');
const { ObservationStore, HISTORY_LIMIT } = require('../src/observations/store');

function observation(index, asset_id = 'test-vehicle') {
  const time = new Date(Date.UTC(2026, 0, 1) + index).toISOString();
  return {
    schema_version: '1.0', event_type: 'vehicle_observation',
    observation_id: asset_id + ':' + time, asset_id, observed_at: time, processed_at: time,
    location: { latitude: -90, longitude: 180, accuracy_m: null }, speed_kmh: 0,
    evidence_status: 'telemetry_only', road_surface_condition: 'unknown', pothole_detected: false,
    source: { topic: 'fleetguard-labs_raw-events', partition: 0, offset: '9007199254740993' },
  };
}

test('parses the complete Condense record without converting the source offset or stripping fields', () => {
  const value = { ...observation(0), extra: { producer: 'test' } };
  assert.deepEqual(parseObservation(Buffer.from(JSON.stringify(value))), value);
});

test('rejects malformed messages, unsupported schemas and invalid telemetry', () => {
  for (const bytes of [null, Buffer.alloc(0), '{', '[]', 'null']) assert.equal(parseObservation(bytes), null);
  for (const change of [
    { schema_version: '2.0' }, { event_type: 'fleet_telemetry' }, { observation_id: '' },
    { asset_id: '  ' }, { observed_at: 'invalid' }, { processed_at: null },
    { location: null }, { location: { latitude: 91, longitude: 0, accuracy_m: null } },
    { location: { latitude: 0, longitude: -181, accuracy_m: 0 } },
    { location: { latitude: 0, longitude: 0 } }, { speed_kmh: '15' }, { speed_kmh: -1 },
    { road_surface_condition: 'healthy' }, { pothole_detected: true }, { evidence_status: 'verified' },
    { source: {} }, { source: { topic: 'test', partition: 0, offset: 1 } },
  ]) assert.equal(isObservation({ ...observation(0), ...change }), false);
});

test('keeps bounded event-time history and independent latest vehicle state across late arrivals and replay', () => {
  const store = new ObservationStore();
  const idleVehicle = observation(0, 'test-idle');
  store.add(idleVehicle);
  for (let i = 1; i <= HISTORY_LIMIT + 1; i++) store.add(observation(i));
  const late = observation(-1);
  assert.equal(store.add(late), true);
  assert.equal(store.add(late), false);
  assert.equal(store.add(idleVehicle), false);
  const history = store.observations(HISTORY_LIMIT + 10);
  assert.equal(history.length, HISTORY_LIMIT);
  assert.deepEqual(history.at(-1), observation(2));
  assert.deepEqual(store.vehicles(), [idleVehicle, history[0]]);
  assert.deepEqual(store.summary(), {
    active_vehicle_count: 2, total_processed: HISTORY_LIMIT + 3,
    latest_event_time: observation(HISTORY_LIMIT + 1).observed_at,
  });
});
