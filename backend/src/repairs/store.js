const fs = require('node:fs/promises');
const path = require('node:path');
const { writeJson } = require('../storage/write-json');

const roads = new Set(['RD-012', 'RD-008', 'RD-021', 'RD-035']);
const stages = ['Proposed', 'Approved', 'Completed'];
const fields = ['title', 'roadId', 'description', 'agency', 'start', 'end'];

class RepairError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

function calendarDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(value + 'T');
}

function proposal(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input) ||
      Object.keys(input).some(key => !fields.includes(key))) throw new RepairError(400, 'Invalid proposal fields.');
  const draft = {};
  for (const [key, limit] of [['title', 120], ['agency', 120], ['description', 2000]]) {
    const value = input[key];
    if (typeof value !== 'string' || !value.trim() || value.trim().length > limit) {
      throw new RepairError(400, 'Enter a ' + key + ' of up to ' + limit + ' characters.');
    }
    draft[key] = value.trim();
  }
  if (!roads.has(input.roadId)) throw new RepairError(400, 'Choose a supported road segment.');
  if (!calendarDate(input.start) || !calendarDate(input.end) || input.start > input.end) {
    throw new RepairError(400, 'Enter a valid work window with the end on or after the start.');
  }
  return { ...draft, roadId: input.roadId, start: input.start, end: input.end };
}

function validStored(item) {
  if (!Number.isSafeInteger(item?.id) || item.id < 1 || !Array.isArray(item.history)) return false;
  proposal(Object.fromEntries(fields.map(key => [key, item[key]])));
  return stages.includes(item.status) && item.history.length === stages.indexOf(item.status) + 1 &&
    item.history.every((entry, i) => entry.status === stages[i] && typeof entry.at === 'string' &&
      Number.isFinite(Date.parse(entry.at))) &&
    item.createdAt === item.history[0].at && item.updatedAt === item.history.at(-1).at;
}

function ensureAvailable(items, draft) {
  const conflict = items.find(item => item.id !== draft.id && item.roadId === draft.roadId &&
    item.status !== 'Completed' && item.start <= draft.end && draft.start <= item.end);
  if (conflict) throw new RepairError(409, 'Work window overlaps demo PR #' + conflict.id +
    ' (' + conflict.start + ' to ' + conflict.end + '). Choose different dates.');
}

class RepairStore {
  #file;
  #writes = Promise.resolve();
  constructor(file = path.join(__dirname, '../../data/repair-prs.json')) { this.#file = file; }

  async list() {
    try {
      const snapshot = JSON.parse(await fs.readFile(this.#file, 'utf8'));
      if (snapshot.version !== 1 || !Array.isArray(snapshot.items) || !snapshot.items.every(validStored) ||
          new Set(snapshot.items.map(item => item.id)).size !== snapshot.items.length) throw new Error();
      return snapshot.items;
    } catch (error) {
      if (error.code === 'ENOENT') return [];
      throw new RepairError(503, 'Saved demo PRs are unavailable.');
    }
  }

  #change(update) {
    // Conflict checks, ID allocation, and atomic replacement share one writer.
    const operation = this.#writes.then(async () => {
      const items = await this.list();
      const item = update(items);
      await writeJson(this.#file, { version: 1, items });
      return item;
    });
    this.#writes = operation.catch(() => {});
    return operation;
  }

  create(input) {
    return this.#change(items => {
      const draft = proposal(input);
      ensureAvailable(items, draft);
      const at = new Date().toISOString();
      const id = items.reduce((max, item) => Math.max(max, item.id), 0) + 1;
      const item = { ...draft, id, status: 'Proposed', createdAt: at, updatedAt: at, history: [{ status: 'Proposed', at }] };
      items.unshift(item);
      return item;
    });
  }

  transition(id, status) {
    return this.#change(items => {
      const item = items.find(item => item.id === id);
      if (!item) throw new RepairError(404, 'Demo PR not found.');
      if (stages[stages.indexOf(item.status) + 1] !== status || !['Approved', 'Completed'].includes(status)) {
        throw new RepairError(409, 'This demo PR cannot move from ' + item.status + ' to the requested status.');
      }
      if (status === 'Approved') ensureAvailable(items, item);
      const at = new Date().toISOString();
      item.status = status;
      item.updatedAt = at;
      item.history.push({ status, at });
      return item;
    });
  }
}

module.exports = { RepairStore, RepairError };
