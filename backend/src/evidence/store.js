const fs = require('node:fs/promises');
const { writeJson } = require('../storage/write-json');
const { isEvidence } = require('./validation');

const slotOf = event => event.event_type === 'road_assessment' ? event.phase : 'verification';
const idOf = event => event.event_type === 'road_assessment' ? event.assessment_id : event.verification_id;
const emptyRoad = road_id => ({ road_id, before: null, after: null, verification: null });

const emptyRun = event => ({ ...emptyRoad(event.road_id), run_id: event.run_id, repair_pr_id: event.repair_pr_id });
const keyOf = event => event.run_id === undefined ? 'road:' + event.road_id : 'run:' + event.run_id;
const emptyGroup = event => event.run_id === undefined ? emptyRoad(event.road_id) : emptyRun(event);
const matches = (group, event) => group.road_id === event.road_id &&
  group.run_id === event.run_id && group.repair_pr_id === event.repair_pr_id;

class SnapshotError extends Error {}

class EvidenceStore {
  #file;
  #roads = new Map();
  #seen = new Set();
  #loaded = false;
  #writes = Promise.resolve();

  constructor(file) {
    this.#file = file;
  }

  get loaded() { return this.#loaded; }
  get(roadId) { return this.#roads.get('road:' + roadId); }
  all() { return Array.from(this.#roads.values()).filter(group => group.run_id === undefined); }
  getRun(runId) { return this.#roads.get('run:' + runId); }

  async restore() {
    if (this.#loaded) return;
    let contents;
    try {
      contents = await fs.readFile(this.#file, 'utf8');
    } catch (error) {
      if (error.code !== 'ENOENT') throw new SnapshotError('Snapshot read failed');
      this.#loaded = true;
      return;
    }
    try {
      const snapshot = JSON.parse(contents);
      if (snapshot.version !== 1 || !Array.isArray(snapshot.events) || !Array.isArray(snapshot.seen_ids) ||
          !snapshot.seen_ids.every(id => typeof id === 'string' && id.length)) throw new Error();
      const seen = new Set(snapshot.seen_ids);
      const roads = new Map();
      for (const event of snapshot.events) {
        if (!isEvidence(event) || !seen.has(idOf(event))) throw new Error();
        const key = keyOf(event);
        const road = roads.get(key) ?? emptyGroup(event);
        if (!matches(road, event)) throw new Error();
        const slot = slotOf(event);
        if (road[slot]) throw new Error();
        road[slot] = event;
        roads.set(key, road);
      }
      this.#roads = roads;
      this.#seen = seen;
      this.#loaded = true;
    } catch {
      throw new SnapshotError('Invalid evidence snapshot');
    }
  }

  add(event) {
    const write = this.#writes.then(() => this.#save(event));
    this.#writes = write.catch(() => {});
    return write;
  }

  async #save(event) {
    if (!this.#loaded) throw new SnapshotError('Snapshot has not been restored');
    if (!isEvidence(event) || this.#seen.has(idOf(event))) return false;
    const roads = new Map(this.#roads);
    const key = keyOf(event);
    const road = roads.get(key) ?? emptyGroup(event);
    if (!matches(road, event)) return false;
    const slot = slotOf(event);
    const current = road[slot];
    if (!current || Date.parse(event.processed_at) >= Date.parse(current.processed_at)) {
      roads.set(key, { ...road, [slot]: event });
    }
    const events = Array.from(roads.values()).flatMap(r => [r.before, r.after, r.verification].filter(Boolean));
    const snapshot = { version: 1, events, seen_ids: [...this.#seen, idOf(event)] };
    try {
      await writeJson(this.#file, snapshot);
    } catch {
      throw new SnapshotError('Snapshot write failed');
    }
    this.#roads = roads;
    this.#seen.add(idOf(event));
    return true;
  }
}

module.exports = { EvidenceStore, SnapshotError };
