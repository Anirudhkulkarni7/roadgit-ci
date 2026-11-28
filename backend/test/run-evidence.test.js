const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { EvidenceStore } = require('../src/evidence/store');
const { isEvidence } = require('../src/evidence/validation');

const source = { topic: 'fleetguard-labs_surface-readings', partition: 1, offset: '23' };
const metrics = { sample_count: 12, simulated_vehicle_count: 3, mean_vibration_rms_g: 0.335, min_vibration_rms_g: 0.28, max_vibration_rms_g: 0.39 };
const after = { ...metrics, mean_vibration_rms_g: 0.0658, min_vibration_rms_g: 0.04, max_vibration_rms_g: 0.09 };
const base = {
  schema_version: '1.0', road_id: 'RD-012', processed_at: '2026-11-28T10:00:00Z',
  thresholds: { elevatedBeforeG: 0.25, lowAfterG: 0.12, minimumReductionPct: 60 },
  evidence_source: 'synthetic_hackathon_demo', evidence_quality: 'synthetic_only',
};
const legacy = {
  ...base, event_type: 'road_ci_verification', verification_id: 'RD-012:synthetic-before-after:v1',
  verification_result: 'passed', before: metrics, after, reduction_percent: 80.36,
  physical_repair_verified: false, note: 'Synthetic only', input_sources: { before: source, after: source },
};
const verdict = (run_id, repair_pr_id) => ({
  ...legacy, run_id, repair_pr_id, verification_id: 'RD-012:verification:run:' + run_id,
});
const assessment = (run_id, repair_pr_id, phase) => ({
  ...base, run_id, repair_pr_id, phase, event_type: 'road_assessment',
  assessment_id: 'RD-012:' + phase + ':run:' + run_id,
  assessment_status: phase === 'before' ? 'elevated_vibration_in_demo' : 'low_vibration_in_demo',
  physical_pothole_confirmed: false, metrics: phase === 'before' ? metrics : after, source,
});

async function fileFor(t) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'roadgit-run-evidence-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  return path.join(dir, 'evidence.json');
}

test('validates exact run-specific IDs and rejects partial or invalid PR correlation', () => {
  assert.equal(isEvidence(legacy), true);
  assert.equal(isEvidence(verdict('run-a', 1)), true);
  assert.equal(isEvidence(assessment('run-a', 1, 'before')), true);
  for (const invalid of [
    { ...legacy, run_id: 'run-a' },
    { ...legacy, repair_pr_id: 1 },
    { ...verdict('run-a', 1), repair_pr_id: 0 },
    { ...verdict('run-a', 1), verification_id: legacy.verification_id },
    { ...verdict('run-a', 1), run_id: 'bad:id' },
    { ...verdict('run-a', 1), road_id: 'RD-008' },
    { ...assessment('run-a', 1, 'before'), assessment_id: 'other' },
  ]) assert.equal(isEvidence(invalid), false);
});

test('preserves legacy snapshot and isolates two PR runs across restart and duplicate delivery', async t => {
  const file = await fileFor(t);
  await fs.writeFile(file, JSON.stringify({ version: 1, events: [legacy], seen_ids: [legacy.verification_id] }));
  const store = new EvidenceStore(file);
  await store.restore();
  const a = verdict('run-a', 1);
  const b = { ...verdict('run-b', 2), verification_result: 'failed', after: metrics, reduction_percent: 0 };
  const beforeA = assessment('run-a', 1, 'before');
  const afterA = assessment('run-a', 1, 'after');
  assert.deepEqual(await Promise.all([beforeA, b, a, afterA, a].map(x => store.add(x))), [true, true, true, true, false]);
  assert.deepEqual(store.all(), [{ road_id: 'RD-012', before: null, after: null, verification: legacy }]);
  assert.deepEqual(store.getRun('run-a'), { road_id: 'RD-012', run_id: 'run-a', repair_pr_id: 1, before: beforeA, after: afterA, verification: a });
  const reopened = new EvidenceStore(file);
  await reopened.restore();
  assert.deepEqual(reopened.getRun('run-a'), store.getRun('run-a'));
  assert.equal(reopened.getRun('run-b').verification.verification_result, 'failed');
  assert.deepEqual(reopened.get('RD-012'), store.get('RD-012'));
  assert.equal(await reopened.add(a), false);
});

test('rejects mixed PR ownership within a run and accepts subsequent correct evidence', async t => {
  const store = new EvidenceStore(await fileFor(t));
  await store.restore();
  await store.add(assessment('run-a', 1, 'before'));
  assert.equal(await store.add(verdict('run-a', 2)), false);
  assert.equal(store.getRun('run-a').verification, null);
  assert.equal(await store.add(verdict('run-a', 1)), true);
  assert.equal(store.getRun('run-a').verification.repair_pr_id, 1);
});
