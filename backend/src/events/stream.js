class ObservationStream {
  #clients = new Set();
  #timer;

  constructor(heartbeatMs = 15_000) {
    this.#timer = setInterval(() => this.#broadcast(': heartbeat\n\n'), heartbeatMs);
    this.#timer.unref();
  }

  subscribe(res) {
    res.set({
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      'X-Accel-Buffering': 'no',
    });
    res.flushHeaders();
    res.once('close', () => this.#clients.delete(res));
    res.once('error', () => res.destroy());
    this.#clients.add(res);
    res.write('event: ready\ndata: {}\n\n');
  }

  #broadcast(frame) {
    for (const res of this.#clients) {
      // EventSource reconnects. Never build an unbounded queue behind a slow browser.
      if (res.writableNeedDrain || res.destroyed) {
        this.#clients.delete(res);
        res.destroy();
      } else {
        res.write(frame);
      }
    }
  }

  publish(observation) {
    if (this.#clients.size) {
      this.#broadcast('event: observation\ndata: ' + JSON.stringify(observation) + '\n\n');
    }
  }

  close() {
    clearInterval(this.#timer);
    for (const res of this.#clients) res.end();
    this.#clients.clear();
  }
}

module.exports = { ObservationStream };
