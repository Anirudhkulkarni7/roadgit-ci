const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, 'index.js'), 'utf8');
const inputTopic = 'fleetguard-labs_surface-readings';
const outputTopic = 'fleetguard-labs_road-assessments';

async function harness() {
  const outputs = [];
  let resolveReady;
  let rejectReady;
  let failNext = false;
  let offset = 0;
  const ready = new Promise((resolve, reject) => {
    resolveReady = resolve;
    rejectReady = reject;
  });
  class Kafka {
    consumer() {
      return {
        connect: async () => {},
        disconnect: async () => {},
        subscribe: async ({ topic }) => assert.equal(topic, inputTopic),
        run: async ({ eachMessage }) => resolveReady(eachMessage),
      };
    }
    producer() {
      return {
        connect: async () => {},
        disconnect: async () => {},
        send: async ({ topic, messages }) => {
          assert.equal(topic, outputTopic);
          if (failNext) {
            failNext = false;
            throw new Error('simulated producer failure');
          }
          for (const message of messages) outputs.push({
            key: message.key, event: JSON.parse(message.value),
          });
        },
      };
    }
  }
  vm.runInNewContext(source, {
    require(name) {
      assert.equal(name, 'kafkajs');
      return { Kafka, Partitioners: { DefaultPartitioner: () => {} }, logLevel: { WARN: 2 } };
    },
    process: {
      env: { KAFKA_BROKERS: 'unused', KAFKA_USERNAME: 'unused', KAFKA_PASSWORD: 'unused' },
      once() {},
    },
    console: { log() {}, error(...args) { rejectReady(new Error(args.join(' '))); } },
  }, { filename: 'index.js' });
  const eachMessage = await ready;
  return {
    outputs,
    failNext() { failNext = true; },
    async send(event, key = event.run_id ?? event.road_id) {
      await eachMessage({
        topic: inputTopic, partition: 1,
        message: { key: Buffer.from(key), value: Buffer.from(JSON.stringify(event)), offset: String(offset++) },
      });
    },
  };
}

function readings(runId, prId, phase, vibration) {
  return Array.from({ length: 12 }, (_, i) => ({
    schema_version: '1.0',
    event_type: 'synthetic_surface_reading',
    evidence_source: 'synthetic_hackathon_demo',
    road_id: 'RD-012',
    ...(runId === null ? {} : { run_id: runId, repair_pr_id: prId }),
    sample_id: runId === null ? 'legacy-' + phase + '-' + i : runId + ':' + phase + ':' + i,
    simulated_vehicle_id: 'SIM_' + (i % 3 + 1),
    phase,
    observed_at: '2026-11-28T08:00:00.000Z',
    speed_kmh: 30,
    vibration_rms_g: vibration,
  }));
}

const verdicts = h => h.outputs.map(x => x.event).filter(x => x.event_type === 'road_ci_verification');
async function sendAll(h, events) { for (const event of events) await h.send(event); }

test('interleaved PR runs yield independent passing and failing verdicts; duplicates do not republish', async () => {
  const h = await harness();
  const a = [...readings('run-a', 1, 'before', 0.335), ...readings('run-a', 1, 'after', 0.0658)];
  const b = [...readings('run-b', 2, 'before', 0.335), ...readings('run-b', 2, 'after', 0.25)];
  for (let i = 0; i < a.length; i++) {
    await h.send(a[i]);
    await h.send(b[i]);
  }
  assert.equal(h.outputs.length, 6);
  const results = verdicts(h);
  assert.deepEqual(results.map(x => [x.run_id, x.repair_pr_id, x.verification_result]), [
    ['run-a', 1, 'passed'], ['run-b', 2, 'failed'],
  ]);
  assert.equal(results[0].reduction_percent, 80.36);
  assert.equal(results[0].physical_repair_verified, false);
  assert.notEqual(results[0].verification_id, results[1].verification_id);
  assert.ok(h.outputs.every(x => x.key === x.event.run_id));
  await sendAll(h, a);
  assert.equal(h.outputs.length, 6);
});

test('partial correlation, wrong Kafka keys, mismatched PR IDs and incomplete phases cannot complete a run', async () => {
  const h = await harness();
  const before = readings('run-c', 3, 'before', 0.3);
  const after = readings('run-c', 3, 'after', 0.05);
  await sendAll(h, before);
  await sendAll(h, after.map(x => ({ ...x, repair_pr_id: 4 })));
  for (const event of after) await h.send(event, 'wrong-key');
  await sendAll(h, after.map(({ repair_pr_id, ...x }) => x));
  await sendAll(h, after.slice(0, 11));
  assert.equal(h.outputs.length, 1);
  assert.equal(verdicts(h).length, 0);
  await h.send(after[11]);
  assert.equal(verdicts(h)[0].repair_pr_id, 3);
});

test('zero baseline returns insufficient evidence and a null reduction', async () => {
  const h = await harness();
  await sendAll(h, readings('run-zero', 5, 'before', 0));
  await sendAll(h, readings('run-zero', 5, 'after', 0.05));
  assert.equal(verdicts(h)[0].verification_result, 'insufficient_evidence');
  assert.equal(verdicts(h)[0].reduction_percent, null);
});

test('legacy readings preserve independent evidence IDs and no PR attribution', async () => {
  const h = await harness();
  await sendAll(h, readings(null, null, 'before', 0.335));
  await sendAll(h, readings(null, null, 'after', 0.0658));
  const result = verdicts(h)[0];
  assert.equal(result.verification_id, 'RD-012:synthetic-before-after:v1');
  assert.equal(result.verification_result, 'passed');
  assert.equal(result.reduction_percent, 80.36);
  assert.equal(Object.hasOwn(result, 'run_id'), false);
  assert.equal(Object.hasOwn(result, 'repair_pr_id'), false);
});

test('failed output publication retries on duplicate delivery within the running process', async () => {
  const h = await harness();
  const before = readings('run-retry', 6, 'before', 0.335);
  const after = readings('run-retry', 6, 'after', 0.0658);
  await sendAll(h, before);
  await sendAll(h, after.slice(0, 11));
  h.failNext();
  await assert.rejects(h.send(after[11]), /simulated producer failure/);
  await h.send(after[11]);
  assert.equal(h.outputs.length, 3);
  assert.equal(verdicts(h)[0].verification_result, 'passed');
});
