import assert from 'node:assert/strict'
import test from 'node:test'
import { setImmediate } from 'node:timers/promises'
import { startVehicleStream } from '../src/features/telemetry/vehicleStream.ts'
import { feedStatus } from '../src/features/telemetry/useVehicleTelemetry.ts'

function observation(second, asset = 'TRUCK_001') {
  const timestamp = new Date(second * 1000).toISOString()
  return {
    schema_version: '1.0', event_type: 'vehicle_observation', observation_id: asset + '-' + second,
    asset_id: asset, observed_at: timestamp, processed_at: timestamp,
    location: { latitude: 12, longitude: 77, accuracy_m: null }, speed_kmh: 25,
    evidence_status: 'telemetry_only', road_surface_condition: 'unknown', pothole_detected: false,
    source: { topic: 'test', partition: 0, offset: String(second) },
  }
}

function setup(t) {
  const sources = []
  const requests = []
  const original = globalThis.EventSource
  globalThis.EventSource = class extends EventTarget {
    closed = false
    constructor(path) {
      super()
      assert.equal(path, '/api/events')
      assert.ok(sources.every(source => source.closed), 'only one stream may be open')
      sources.push(this)
    }
    emit(name, data = {}) {
      this.dispatchEvent(new MessageEvent(name, { data: JSON.stringify(data) }))
    }
    close() { this.closed = true }
  }
  t.after(() => {
    if (original) globalThis.EventSource = original
    else delete globalThis.EventSource
  })
  t.mock.method(globalThis, 'fetch', (path, { signal }) => new Promise(resolve => {
    assert.equal(path, '/api/vehicles')
    requests.push({ signal, resolve })
  }))
  let now = 0
  t.mock.method(Date, 'now', () => now)
  const view = { fleet: new Map(), snapshot: 'loading', stream: 'connecting' }
  const feed = startVehicleStream(fleet => { view.fleet = fleet },
    state => { view.snapshot = state }, state => { view.stream = state })
  t.after(() => feed.close())
  return {
    sources, requests, view, feed,
    tick(ms = 5000) { now += ms; feed.tick() },
    async reply(index, rows, status = 200) {
      requests[index].resolve(Response.json(rows, { status }))
      await setImmediate()
    },
  }
}

test('a silent stream recovers through snapshots and returns to SSE only on new observations', async t => {
  const { sources, requests, view, tick, reply } = setup(t)
  await reply(0, [])
  const first = sources[0]
  first.emit('ready')
  await reply(1, [observation(1)])
  assert.equal(view.stream, 'ready')
  first.emit('observation', observation(2))
  assert.equal(view.stream, 'live')
  tick(10_000)
  first.emit('observation', observation(2))
  first.emit('observation', observation(1))
  assert.equal(requests.length, 2, 'healthy SSE does not poll vehicles')
  tick()
  assert.equal(first.closed, true)
  assert.equal(view.stream, 'reconnecting')
  await reply(2, [observation(3)])
  assert.equal(view.stream, 'polling')
  assert.equal(view.fleet.get('TRUCK_001').observation_id, 'TRUCK_001-3')
  tick()
  await reply(3, [observation(4)])
  assert.equal(view.fleet.get('TRUCK_001').observation_id, 'TRUCK_001-4')

  sources[1].emit('ready')
  await reply(4, [observation(4)])
  assert.equal(view.stream, 'polling')
  sources[1].emit('observation', observation(5))
  first.emit('observation', observation(99))
  first.emit('error')
  tick()
  assert.equal(view.stream, 'live')
  assert.equal(view.fleet.get('TRUCK_001').observation_id, 'TRUCK_001-5')
  assert.equal(requests.length, 5)
  assert.equal(sources.length, 2)
})

test('an old GET cannot replace a new session and SSE wins races with its baseline', async t => {
  const { sources, requests, view, tick, reply } = setup(t)
  await reply(0, [observation(9, 'OLD')])
  sources[0].emit('ready')
  await reply(1, [observation(9, 'OLD')])
  sources[0].emit('error')
  tick()
  assert.equal(sources.length, 2)
  assert.equal(requests.length, 3)
  sources[1].emit('ready')
  sources[1].emit('observation', observation(5))
  tick()
  assert.equal(requests.length, 3, 'the replacement baseline waits for the pending GET')
  await reply(2, [observation(99)])
  assert.equal(requests.length, 4)
  assert.equal(view.fleet.get('TRUCK_001').observation_id, 'TRUCK_001-5')
  sources[1].emit('observation', observation(6, 'SECOND'))
  await reply(3, [observation(3)])
  assert.deepEqual([...view.fleet.values()], [observation(5), observation(6, 'SECOND')])
})

test('fallback retries HTTP failures, preserves newer readings and stops cleanly', async t => {
  const { sources, requests, view, feed, tick, reply } = setup(t)
  sources[0].emit('error')
  await reply(0, [], 503)
  assert.equal(view.snapshot, 'error')
  tick()
  await reply(1, [observation(8)])
  assert.equal(view.snapshot, 'ok')
  assert.equal(view.stream, 'polling')
  tick()
  sources[1].emit('error')
  tick()
  assert.equal(sources.length, 2, 'repeated errors cannot starve a slow fallback')
  assert.equal(requests.length, 3)
  await reply(2, [observation(3)])
  assert.deepEqual([...view.fleet.values()], [observation(8)])
  tick()
  feed.close()
  tick()
  assert.ok(sources.every(source => source.closed))
  assert.ok(requests[3].signal.aborted)
  sources.at(-1).emit('ready')
  sources.at(-1).emit('observation', observation(99))
  await reply(3, [])
  assert.deepEqual([...view.fleet.values()], [observation(8)])
  assert.equal(requests.length, 4)
})

test('the badge distinguishes SSE from polling and preserves Kafka and timestamp warnings', () => {
  const feed = {
    summary: { kafka: { connected: true } }, summaryState: 'ok', snapshotState: 'ok',
    vehicles: [observation(1)], now: 60_999,
  }
  assert.equal(feedStatus({ ...feed, streamState: 'ready' }), 'Connecting')
  assert.equal(feedStatus({ ...feed, streamState: 'live' }), 'Live')
  assert.equal(feedStatus({ ...feed, streamState: 'reconnecting' }), 'Stream reconnecting')
  assert.equal(feedStatus({ ...feed, streamState: 'polling' }), 'Polling vehicle snapshots')
  for (const streamState of ['live', 'polling', 'reconnecting']) {
    const stale = { ...feed, now: 61_000, streamState }
    assert.equal(feedStatus(stale), 'Stale telemetry')
    assert.equal(feedStatus({ ...stale, summary: { kafka: { connected: false } } }), 'Kafka disconnected')
  }
})
