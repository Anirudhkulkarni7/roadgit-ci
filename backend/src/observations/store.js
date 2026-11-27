const HISTORY_LIMIT = 1000;

class ObservationStore {
  #history = [];
  #vehicles = new Map();
  #recentIds = new Set();
  #total = 0;

  add(observation) {
    const { asset_id, observation_id, observed_at } = observation;
    const previous = this.#vehicles.get(asset_id);
    if (this.#recentIds.has(observation_id) || previous?.observation_id === observation_id ||
        this.#history.some((entry) => entry.observation.observation_id === observation_id)) {
      return false;
    }
    this.#recentIds.add(observation_id);
    if (this.#recentIds.size > HISTORY_LIMIT) {
      this.#recentIds.delete(this.#recentIds.values().next().value);
    }

    const time = Date.parse(observed_at);
    const entry = { time, observation };
    const index = this.#history.findIndex((item) => item.time <= time);
    this.#history.splice(index < 0 ? this.#history.length : index, 0, entry);
    if (this.#history.length > HISTORY_LIMIT) this.#history.pop();
    if (!previous || time >= Date.parse(previous.observed_at)) this.#vehicles.set(asset_id, observation);
    this.#total++;
    return true;
  }

  observations(limit) {
    return this.#history.slice(0, limit).map((entry) => entry.observation);
  }

  vehicles() {
    return Array.from(this.#vehicles.values());
  }

  summary() {
    return {
      total_processed: this.#total,
      latest_event_time: this.#history[0]?.observation.observed_at ?? null,
      active_vehicle_count: this.#vehicles.size,
    };
  }
}

module.exports = { ObservationStore, HISTORY_LIMIT };
