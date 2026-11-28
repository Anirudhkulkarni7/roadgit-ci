const test = require('node:test');
const assert = require('node:assert/strict');
const { createReadings, createRunReadings, publishRun } = require('../scripts/publishSurfaceReadings');

const run = {
  runId: 'run-1', repairPrId: 1, roadId: 'RD-012',
  startedAt: '2026-11-28T10:00:00.000Z',
};

test('generates 24 correlated, distinct synthetic samples with stable IDs and timestamps on retry', () => {
  const readings = createRunReadings(run);
  assert.equal(readings.length, 24);
  assert.equal(new Set(readings.map(x => x.sample_id)).size, 24);
  assert.deepEqual(readings, createRunReadings(run));
  assert.ok(readings.every(x => x.run_id === run.runId && x.repair_pr_id === 1 &&
    x.sample_id.startsWith(run.runId + ':') && x.evidence_source === 'synthetic_hackathon_demo'));
  for (const phase of ['before', 'after']) {
    const samples = readings.filter(x => x.phase === phase);
    assert.equal(samples.length, 12);
    assert.equal(new Set(samples.map(x => x.simulated_vehicle_id)).size, 3);
    for (const vehicle of new Set(samples.map(x => x.simulated_vehicle_id))) {
      assert.equal(samples.filter(x => x.simulated_vehicle_id === vehicle).length, 4);
    }
  }
  assert.ok(readings[11].observed_at < readings[12].observed_at);
  assert.deepEqual(readings.slice(0,12).map(x=>x.speed_kmh), readings.slice(12).map(x=>x.speed_kmh));
  const second = createRunReadings({ ...run, runId: 'run-2', repairPrId: 2 });
  assert.ok(second.every(x => !readings.some(y => y.sample_id === x.sample_id)));
});

test('supports explicit improved, unimproved and low-baseline synthetic profiles without changing legacy samples', () => {
  const values = (profile, phase) => createRunReadings({ ...run, profile })
    .filter(x => x.phase === phase).map(x => x.vibration_rms_g);
  const before = createReadings('before').map(x => x.vibration_rms_g);
  const after = createReadings('after').map(x => x.vibration_rms_g);
  assert.deepEqual(values('improved', 'before'), before);
  assert.deepEqual(values('improved', 'after'), after);
  assert.deepEqual(values('unimproved', 'after'), before);
  assert.deepEqual(values('low_baseline', 'before'), after);
  assert.ok(createReadings('before').every(x => !Object.hasOwn(x, 'run_id')));
});

test('rejects unsupported road, invalid correlation, time or profile before publishing', async () => {
  let calls = 0;
  const producer = { send: async () => { calls++; } };
  for (const patch of [
    { runId: 'bad:id' }, { repairPrId: 0 }, { roadId: 'RD-008' },
    { startedAt: 'invalid' }, { profile: 'unknown' },
  ]) {
    await assert.rejects(publishRun(producer, { ...run, ...patch }), /Invalid synthetic verification run/);
  }
  assert.equal(calls, 0);
});

test('publishes all readings under one Kafka key and propagates errors without claiming verification', async () => {
  let sent;
  const result = await publishRun({ send: async input => { sent = input; } }, run);
  assert.deepEqual(result, { runId: 'run-1', sampleCount: 24 });
  assert.equal(sent.topic, 'fleetguard-labs_surface-readings');
  assert.equal(sent.acks, -1);
  assert.equal(sent.messages.length, 24);
  assert.ok(sent.messages.every(x => x.key === run.runId && JSON.parse(x.value).run_id === run.runId));
  await assert.rejects(publishRun({ send: async () => { throw new Error('broker failure'); } }, run), /broker failure/);
});
