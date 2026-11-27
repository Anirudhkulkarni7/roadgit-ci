const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { EventEmitter, once } = require('node:events');
const { createApp } = require('../src/app');
const { createAssessmentBridge } = require('../src/kafka/consumer');
const { EvidenceStore, SnapshotError } = require('../src/evidence/store');
const { parseEvidence } = require('../src/evidence/validation');

const source = { topic: 'fleetguard-labs_surface-readings', partition: 1, offset: '9007199254740993' };
const base = {
  schema_version: '1.0', road_id: 'test-road', processed_at: '2026-01-01T00:00:00Z',
  thresholds: { elevatedBeforeG: 0.25, lowAfterG: 0.12, minimumReductionPct: 60 },
  evidence_source: 'synthetic_hackathon_demo', evidence_quality: 'synthetic_only',
};
const metrics = {
  sample_count: 12, simulated_vehicle_count: 3,
  mean_vibration_rms_g: 0.4, min_vibration_rms_g: 0.3, max_vibration_rms_g: 0.5,
};
const before = {
  ...base, event_type: 'road_assessment', phase: 'before', assessment_id: 'test-before',
  assessment_status: 'elevated_vibration_in_demo', physical_pothole_confirmed: false, metrics, source,
};
const after = {
  ...before, assessment_id: 'test-after', phase: 'after', assessment_status: 'low_vibration_in_demo',
  metrics: { ...metrics, mean_vibration_rms_g: 0.1, min_vibration_rms_g: 0.08, max_vibration_rms_g: 0.11 },
};
const verification = {
  ...base, event_type: 'road_ci_verification', verification_id: 'test-check', verification_result: 'passed',
  before: metrics, after: after.metrics, reduction_percent: 75, physical_repair_verified: false,
  note: 'Synthetic comparison only', input_sources: { before: source, after: { ...source, offset: '17' } },
};

async function snapshotPath(t) {
  const parent = path.resolve(os.tmpdir());
  const dir = await fs.mkdtemp(path.join(parent, 'roadgit-evidence-'));
  assert.equal(path.dirname(dir), parent);
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  return path.join(dir, 'data', 'road-evidence.json');
}

test('accepts both Condense schemas intact and ignores malformed or unsupported records', () => {
  for (const event of [before, after, verification,
    { ...verification, verification_result: 'failed', reduction_percent: -10 },
    { ...verification, verification_result: 'insufficient_evidence', before: { ...metrics, mean_vibration_rms_g: 0 }, reduction_percent: null },
  ]) assert.deepEqual(parseEvidence(Buffer.from(JSON.stringify(event))), event);
  for (const bytes of [null, Buffer.alloc(0), '{invalid', '[]', 'null']) assert.equal(parseEvidence(bytes), null);
  for (const event of [
    { ...before, assessment_id: '' }, { ...before, schema_version: '2.0' }, { ...before, phase: 'unknown' },
    { ...before, assessment_status: 'healthy' }, { ...before, evidence_quality: 'verified' },
    { ...before, physical_pothole_confirmed: true }, { ...before, source: { ...source, offset: 17 } },
    { ...before, metrics: { ...metrics, mean_vibration_rms_g: '0.4' } }, { ...before, processed_at: 'invalid' },
    { ...after, thresholds: { low_after_g: 0.12 } }, { ...after, event_type: 'synthetic_surface_reading' },
    { ...verification, before: null }, { ...verification, input_sources: {} }, { ...verification, note: null },
    { ...verification, verification_id: null }, { ...verification, verification_result: 'verified' },
    { ...verification, physical_repair_verified: true }, { ...verification, reduction_percent: null },
  ]) assert.equal(parseEvidence(JSON.stringify(event)), null);
});

test('persists distinct events, orders each slot by processed_at, and deduplicates across restart', async t => {
  const file = await snapshotPath(t);
  const store = new EvidenceStore(file);
  await store.restore();
  assert.deepEqual(store.all(), []);
  const secondRoad = { ...before, road_id: 'other-road', assessment_id: 'other-before' };
  assert.deepEqual(await Promise.all([verification, after, before, before, secondRoad].map(e => store.add(e))),
    [true, true, true, false, true]);
  const latest = { ...before, assessment_id: 'new-before', processed_at: '2026-01-02T00:00:00Z' };
  await store.add(latest);
  await store.add({ ...before, assessment_id: 'late-before' });
  const reopened = new EvidenceStore(file);
  await reopened.restore();
  assert.deepEqual(reopened.get(base.road_id), { road_id: base.road_id, before: latest, after, verification });
  assert.deepEqual(reopened.get(secondRoad.road_id), { road_id: secondRoad.road_id, before: secondRoad, after: null, verification: null });
  assert.equal(await reopened.add({ ...before, processed_at: '2026-01-03T00:00:00Z' }), false);
  assert.equal(await reopened.add(verification), false);
  assert.deepEqual(await fs.readdir(path.dirname(file)), [path.basename(file)]);
});

test('a failed snapshot write can be retried and a corrupt snapshot is preserved', async t => {
  const file = await snapshotPath(t);
  const store = new EvidenceStore(file);
  await store.restore();
  await fs.writeFile(path.dirname(file), 'blocks directory creation');
  await assert.rejects(store.add(before), SnapshotError);
  assert.deepEqual(store.all(), []);
  await fs.unlink(path.dirname(file));
  assert.equal(await store.add(before), true);
  await fs.writeFile(file, '{truncated');
  const reopened = new EvidenceStore(file);
  await assert.rejects(reopened.restore(), SnapshotError);
  await assert.rejects(reopened.add(after), SnapshotError);
  assert.equal(await fs.readFile(file, 'utf8'), '{truncated');
});

test('assessment consumer delivers retained events to both routes independently of vehicle health', async t => {
  const evidence = new EvidenceStore(await snapshotPath(t));
  const consumer = new EventEmitter();
  const eventNames = ['GROUP_JOIN', 'HEARTBEAT', 'REQUEST_TIMEOUT', 'REBALANCING', 'DISCONNECT', 'CRASH'];
  consumer.events = Object.fromEntries(eventNames.map(name => [name, name]));
  consumer.connect = async () => {};
  consumer.subscribe = async options => {
    assert.deepEqual(options, { topic: 'fleetguard-labs_road-assessments', fromBeginning: true });
  };
  const running = once(consumer, 'running');
  consumer.run = async ({ eachMessage }) => consumer.emit('running', eachMessage);
  consumer.disconnect = async () => consumer.emit('DISCONNECT');
  const assessmentBridge = createAssessmentBridge(consumer, evidence);
  const vehicleStatus = { connected: false, state: 'retrying', error: 'broker_unreachable' };
  const app = createApp({ bridge: { status: () => vehicleStatus }, evidence, assessmentBridge });
  const server = app.listen(0, '127.0.0.1');
  t.after(async () => {
    await assessmentBridge.stop();
    await new Promise(resolve => server.close(resolve));
  });
  await once(server, 'listening');
  const get = route => fetch('http://127.0.0.1:' + server.address().port + route);
  assert.equal((await get('/api/road-evidence')).status, 503);
  void assessmentBridge.start();
  const [eachMessage] = await running;
  consumer.emit('GROUP_JOIN');
  const kafka = { connected: true, state: 'connected', error: null };
  assert.deepEqual(await (await get('/api/road-evidence')).json(), { kafka, roads: [] });
  const missing = await get('/api/road-evidence/missing');
  assert.equal(missing.status, 404);
  assert.deepEqual((await missing.json()).kafka, kafka);
  for (const value of [null, '{', '{}', JSON.stringify(verification)]) await eachMessage({ message: { value } });
  const url = '/api/road-evidence/' + base.road_id;
  const road = { road_id: base.road_id, before: null, after: null, verification };
  assert.deepEqual(await (await get(url)).json(), { kafka, road });
  for (const event of [after, before, before]) await eachMessage({ message: { value: JSON.stringify(event) } });
  assert.deepEqual(await (await get('/api/road-evidence')).json(), { kafka, roads: [{ ...road, before, after }] });
  assert.deepEqual(await (await get('/health')).json(), { status: 'degraded', kafka: vehicleStatus });
  await assessmentBridge.stop();
  const offline = await (await get(url)).json();
  assert.equal(offline.kafka.connected, false);
  assert.deepEqual(offline.road, { ...road, before, after });
});
