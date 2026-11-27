const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { isEvidence } = require('./validation');

const slotOf = event => event.event_type === 'road_assessment' ? event.phase : 'verification';
const idOf = event => event.event_type === 'road_assessment' ? event.assessment_id : event.verification_id;
const emptyRoad = road_id => ({ road_id, before: null, after: null, verification: null });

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
  get(roadId) { return this.#roads.get(roadId); }
  all() { return Array.from(this.#roads.values()); }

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
        const road = roads.get(event.road_id) ?? emptyRoad(event.road_id);
        const slot = slotOf(event);
        if (road[slot]) throw new Error();
        road[slot] = event;
        roads.set(road.road_id, road);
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
    const road = roads.get(event.road_id) ?? emptyRoad(event.road_id);
    const slot = slotOf(event);
    const current = road[slot];
    if (!current || Date.parse(event.processed_at) >= Date.parse(current.processed_at)) {
      roads.set(road.road_id, { ...road, [slot]: event });
    }
    const events = Array.from(roads.values()).flatMap(r => [r.before, r.after, r.verification].filter(Boolean));
    const snapshot = { version: 1, events, seen_ids: [...this.#seen, idOf(event)] };
    const temp = this.#file + '.' + randomUUID() + '.tmp';
    try {
      await fs.mkdir(path.dirname(this.#file), { recursive: true });
      await fs.writeFile(temp, JSON.stringify(snapshot), { flag: 'wx', mode: 0o600, flush: true });
      await fs.rename(temp, this.#file);
    } catch {
      await fs.rm(temp, { force: true }).catch(() => {});
      throw new SnapshotError('Snapshot write failed');
    }
    this.#roads = roads;
    this.#seen.add(idOf(event));
    return true;
  }
}

module.exports = { EvidenceStore, SnapshotError };
