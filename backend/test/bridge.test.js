const test = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter, once } = require('node:events');
const { setImmediate: nextTurn } = require('node:timers/promises');
const { readConfig } = require('../src/config');
const { createBridge } = require('../src/kafka/consumer');
const { ObservationStore } = require('../src/observations/store');
const { ObservationStream } = require('../src/events/stream');
const { createApp } = require('../src/app');

class TestConsumer extends EventEmitter {
  events = Object.fromEntries(
    ['GROUP_JOIN', 'HEARTBEAT', 'REQUEST_TIMEOUT', 'REBALANCING', 'DISCONNECT', 'CRASH'].map((key) => [key, key])
  );
  async connect() {}
  async subscribe(options) { this.subscription = options; }
  async run({ eachMessage }) { this.deliver = (value) => eachMessage({ message: { value } }); }
  async disconnect() { this.emit('DISCONNECT'); }
}

test('missing configuration identifies the required keys', () => {
  assert.throws(() => readConfig({}), /KAFKA_BROKERS, KAFKA_USERNAME, KAFKA_PASSWORD/);
});

test('recovers from initial failure and waits for group membership before reporting connectivity', { timeout: 5000 }, async (t) => {
  const consumer = new TestConsumer();
  const bridge = createBridge(consumer, new ObservationStore(), { publish() {} });
  const running = once(consumer, 'running');
  let attempts = 0;
  consumer.connect = async () => {
    if (++attempts === 1) throw new Error('unavailable');
  };
  consumer.run = async () => consumer.emit('running');
  t.after(() => bridge.stop());
  void bridge.start();
  await nextTurn();
  assert.deepEqual(bridge.status(), { state: 'retrying', connected: false, error: 'consumer_failed' });
  await running;
  assert.equal(attempts, 2);
  assert.equal(bridge.status().connected, false);
  consumer.emit('GROUP_JOIN');
  assert.deepEqual(bridge.status(), { state: 'connected', connected: true, error: null });
});

test('serves consumer records through REST and SSE and reports real group lifecycle transitions', { timeout: 5000 }, async (t) => {
  const consumer = new TestConsumer();
  const store = new ObservationStore();
  const stream = new ObservationStream(25);
  const bridge = createBridge(consumer, store, stream);
  const origin = 'http://localhost:5173';
  const server = createApp({ origin, store, stream, bridge }).listen(0, '127.0.0.1');
  const abort = new AbortController();
  t.after(async () => {
    abort.abort();
    stream.close();
    server.closeAllConnections();
    await Promise.all([new Promise((resolve) => server.close(resolve)), bridge.stop()]);
  });
  await once(server, 'listening');
  const get = (route) => fetch('http://127.0.0.1:' + server.address().port + route, { signal: abort.signal });
  void bridge.start();
  assert.equal((await get('/health')).status, 503);
  assert.deepEqual(await (await get('/api/observations')).json(), []);
  assert.deepEqual(consumer.subscription, { topic: 'fleetguard-labs_road-signals', fromBeginning: false });
  consumer.emit('GROUP_JOIN');
  assert.equal((await get('/health')).status, 200);

  const response = await get('/api/events');
  assert.match(response.headers.get('content-type'), /text\/event-stream/);
  assert.equal(response.headers.get('access-control-allow-origin'), origin);
  const reader = response.body.getReader();
  let frames = '';
  async function until(marker) {
    while (!frames.includes(marker)) {
      const { done, value } = await reader.read();
      assert.equal(done, false);
      frames += Buffer.from(value).toString();
    }
  }
  await until('event: ready\ndata: {}\n\n');
  const event = {
    schema_version: '1.0', event_type: 'vehicle_observation', observation_id: 'test-1',
    asset_id: 'test-truck', observed_at: '2026-01-01T00:00:00Z', processed_at: '2026-01-01T00:00:01Z',
    location: { latitude: 0, longitude: 0, accuracy_m: 1 }, speed_kmh: 0,
    evidence_status: 'telemetry_only', road_surface_condition: 'unknown', pothole_detected: false,
    source: { topic: 'fleetguard-labs_raw-events', partition: 1, offset: '42' },
  };
  await consumer.deliver(null);
  await consumer.deliver(JSON.stringify(event));
  await consumer.deliver(JSON.stringify(event));
  await until('event: observation\ndata: ' + JSON.stringify(event) + '\n\n');
  await until(': heartbeat\n\n');
  for (const route of ['/api/observations?limit=1', '/api/vehicles']) {
    assert.deepEqual(await (await get(route)).json(), [event]);
  }
  assert.equal((await get('/api/observations?limit=-1')).status, 400);
  assert.deepEqual(await (await get('/api/summary')).json(), {
    total_processed: 1, latest_event_time: event.observed_at, active_vehicle_count: 1,
    kafka: { state: 'connected', connected: true, error: null },
  });
  consumer.emit('REBALANCING');
  assert.equal(bridge.status().connected, false);
  consumer.emit('CRASH', { payload: { error: { type: 'GROUP_AUTHORIZATION_FAILED' } } });
  await nextTurn();
  assert.deepEqual(bridge.status(), { state: 'retrying', connected: false, error: 'authorization_failed' });
  await bridge.stop();
  assert.equal(bridge.status().state, 'stopped');
});
