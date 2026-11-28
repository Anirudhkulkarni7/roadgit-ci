const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { once } = require('node:events');
const { createApp } = require('../src/app');
const { RepairStore } = require('../src/repairs/store');

const draft = {
  title: 'Market junction demo', roadId: 'RD-012', agency: 'Demo crew',
  description: 'Plan the demo resurfacing window.', start: '2026-12-01', end: '2026-12-03',
};

async function setup(t) {
  const parent = path.resolve(os.tmpdir());
  const dir = await fs.mkdtemp(path.join(parent, 'roadgit-pr-test-'));
  assert.equal(path.dirname(dir), parent);
  const file = path.join(dir, 'repair-prs.json');
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const store = new RepairStore(file);
  return { store, file };
}

test('rejects invalid proposals and prevents clients from supplying lifecycle fields', async t => {
  const { store } = await setup(t);
  for (const invalid of [null, {}, [], ...[
    { title: ' ' }, { description: 'x'.repeat(2001) }, { agency: null }, { roadId: 'unknown' },
    { end: '2026-11-30' }, { start: '2026-02-30' }, { end: '12/10/2026' }, { status: 'Completed' },
  ].map(fields => ({ ...draft, ...fields }))]) {
    await assert.rejects(store.create(invalid), { status: 400 });
  }
  assert.deepEqual(await store.list(), []);
});

test('serializes competing windows, includes shared dates, and allows other roads or disjoint windows', async t => {
  const { store } = await setup(t);
  const attempts = await Promise.allSettled([store.create(draft), store.create({ ...draft, start: draft.end })]);
  assert.equal(attempts[0].status, 'fulfilled');
  assert.equal(attempts[1].reason.status, 409);
  const first = attempts[0].value;
  await store.transition(first.id, 'Approved');
  await assert.rejects(store.create(draft), { status: 409 });
  await store.create({ ...draft, roadId: 'RD-008' });
  await store.create({ ...draft, start: '2026-12-04', end: '2026-12-04' });
  await store.transition(first.id, 'Completed');
  await store.create(draft);
  assert.equal((await store.list()).length, 4);
});

test('serves the lifecycle, rejects invalid transitions and restores exact history from disk', async t => {
  const { store, file } = await setup(t);
  const server = createApp({ repairs: store }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => server.close(resolve)));
  const url = 'http://127.0.0.1:' + server.address().port + '/api/repair-prs';
  const post = (suffix, data) => fetch(url + suffix, { method: 'POST',
    headers: { 'Content-Type': 'application/json' }, body: data && JSON.stringify(data) });
  assert.deepEqual(await (await fetch(url)).json(), []);
  assert.equal((await fetch(url + '/128')).status, 404);
  assert.equal((await post('', {})).status, 400);
  const created = await post('', draft);
  assert.equal(created.status, 201);
  const item = await created.json();
  const byId = '/' + item.id;
  assert.equal((await post('', draft)).status, 409);
  assert.equal((await post(byId + '/complete')).status, 409);
  assert.equal((await post(byId + '/approve')).status, 200);
  assert.equal((await post(byId + '/approve')).status, 409);
  const completed = await (await post(byId + '/complete')).json();
  assert.equal((await post(byId + '/complete')).status, 409);
  assert.equal(completed.status, 'Completed');
  assert.deepEqual(completed.history.map(entry => entry.status), ['Proposed', 'Approved', 'Completed']);
  assert.ok(completed.history.every(entry => Number.isFinite(Date.parse(entry.at))));
  assert.equal(item.createdAt, completed.history[0].at);
  assert.equal(completed.updatedAt, completed.history[2].at);
  assert.deepEqual(await (await fetch(url + byId)).json(), completed);
  assert.deepEqual(await new RepairStore(file).list(), [completed]);
});

test('preserves unreadable snapshots and recovers once storage is available', async t => {
  const { store, file } = await setup(t);
  await fs.writeFile(file, 'broken');
  await assert.rejects(store.create(draft), { status: 503 });
  assert.equal(await fs.readFile(file, 'utf8'), 'broken');
  await fs.unlink(file);
  assert.equal((await store.create(draft)).status, 'Proposed');
});
