const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { once } = require('node:events');
const { createApp } = require('../src/app');
const { RepairStore } = require('../src/repairs/store');
const { EvidenceStore } = require('../src/evidence/store');

const draft = {
  title: 'Synthetic repair', roadId: 'RD-012', agency: 'Demo crew',
  description: 'Synthetic verification only', start: '2026-12-01', end: '2026-12-02',
};

async function setup(t, publish) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'roadgit-trigger-'));
  const file = path.join(dir, 'repairs.json');
  const repairs = new RepairStore(file);
  const evidence = new EvidenceStore(path.join(dir, 'evidence.json'));
  await evidence.restore();
  const server = createApp({ repairs, evidence, publish,
    assessmentBridge: { status: () => ({ connected: true, state: 'connected', error: null }) },
  }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    await fs.rm(dir, { recursive: true, force: true });
  });
  const url = 'http://127.0.0.1:' + server.address().port + '/api/repair-prs';
  const post = (suffix, body) => fetch(url + suffix, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  async function approved(input = draft) {
    const created = await post('', input);
    assert.equal(created.status, 201);
    const item = await created.json();
    assert.equal((await post('/' + item.id + '/approve')).status, 200);
    return '/' + item.id;
  }
  return { repairs, file, evidence, post, approved, get: suffix => fetch(url + suffix) };
}

function verdict(run, result = 'passed') {
  const before = { sample_count: 12, simulated_vehicle_count: 3, mean_vibration_rms_g: 0.335, min_vibration_rms_g: 0.28, max_vibration_rms_g: 0.39 };
  const after = { ...before, mean_vibration_rms_g: 0.0658, min_vibration_rms_g: 0.04, max_vibration_rms_g: 0.09 };
  const source = { topic: 'fleetguard-labs_surface-readings', partition: 0, offset: '23' };
  return {
    schema_version: '1.0', event_type: 'road_ci_verification', road_id: run.roadId,
    run_id: run.runId, repair_pr_id: run.repairPrId,
    verification_id: 'RD-012:verification:run:' + run.runId,
    verification_result: result, before, after: result === 'failed' ? before : after,
    reduction_percent: result === 'failed' ? 0 : 80.36,
    thresholds: { elevatedBeforeG: 0.25, lowAfterG: 0.12, minimumReductionPct: 60 },
    evidence_source: 'synthetic_hackathon_demo', evidence_quality: 'synthetic_only',
    physical_repair_verified: false, note: 'Synthetic only',
    input_sources: { before: source, after: source }, processed_at: new Date().toISOString(),
  };
}

test('completion persists run before publishing; only matching Condense evidence establishes verdict', async t => {
  let h;
  const calls = [];
  h = await setup(t, async run => {
    calls.push(run);
    const stored = (await new RepairStore(h.file).list()).find(x => x.id === run.repairPrId);
    assert.equal(stored.status, 'Completed');
    assert.equal(stored.verificationRun.runId, run.runId);
    assert.equal(stored.verificationRun.publication, 'queued');
  });
  const id = await h.approved();
  assert.equal((await h.post(id + '/complete', { profile: 'bad' })).status, 400);
  const res = await h.post(id + '/complete', { profile: 'improved' });
  assert.equal(res.status, 200);
  const item = await res.json();
  assert.equal(item.verificationRun.publication, 'published');
  assert.equal(calls.length, 1);
  assert.equal((await h.post(id + '/complete')).status, 409);
  assert.equal((await h.post(id + '/verification/retry')).status, 409);
  assert.equal((await (await h.get(id + '/verification')).json()).status, 'running');
  assert.equal(await h.evidence.add(verdict({ ...item.verificationRun, runId: 'unrelated-run' })), true);
  assert.equal((await (await h.get(id + '/verification')).json()).status, 'running');
  await h.evidence.add(verdict(item.verificationRun));
  const result = await (await h.get(id + '/verification')).json();
  assert.equal(result.status, 'passed');
  assert.equal(result.evidence.verification.run_id, item.verificationRun.runId);
  assert.equal((await h.post(id + '/verification/retry')).status, 409);
  const second = await h.approved();
  const secondItem = await (await h.post(second + '/complete', { profile: 'unimproved' })).json();
  assert.notEqual(secondItem.verificationRun.runId, item.verificationRun.runId);
  assert.equal(secondItem.verificationRun.profile, 'unimproved');
  await h.evidence.add(verdict(secondItem.verificationRun, 'failed'));
  assert.equal((await (await h.get(second + '/verification')).json()).status, 'failed');
  assert.equal((await (await h.get(id + '/verification')).json()).status, 'passed');
});

test('publication failure leaves completed PR intact; retry uses identical persisted run', async t => {
  const calls = [];
  const h = await setup(t, async run => {
    calls.push(run);
    if (calls.length === 1) throw new Error('broker unavailable');
  });
  const id = await h.approved();
  const item = await (await h.post(id + '/complete')).json();
  assert.equal(item.status, 'Completed');
  assert.equal(item.verificationRun.publication, 'publish_failed');
  assert.equal((await (await h.get(id + '/verification')).json()).status, 'publish_failed');
  const retried = await (await h.post(id + '/verification/retry')).json();
  assert.equal(retried.verificationRun.publication, 'published');
  assert.equal(calls.length, 2);
  for (const key of ['runId','repairPrId','roadId','startedAt','profile']) assert.equal(calls[0][key], calls[1][key]);
  assert.deepEqual(retried.history, item.history);
  assert.equal((await (await h.get(id + '/verification')).json()).status, 'running');
});

test('unsupported roads and pre-existing completed PRs never trigger synthetic verification', async t => {
  let calls = 0;
  const h = await setup(t, async () => { calls++; });
  const other = await h.approved({ ...draft, roadId: 'RD-008' });
  const item = await (await h.post(other + '/complete')).json();
  assert.equal(item.status, 'Completed');
  assert.equal(item.verificationRun, undefined);
  assert.equal((await (await h.get(other + '/verification')).json()).status, 'unsupported');
  const legacy = await h.repairs.create(draft);
  await h.repairs.transition(legacy.id, 'Approved');
  await h.repairs.transition(legacy.id, 'Completed');
  assert.equal((await (await h.get('/' + legacy.id + '/verification')).json()).status, 'not_started');
  assert.equal(calls, 0);
});
