const path = require('node:path');
const dotenv = require('dotenv');
const { createApp } = require('./app');
const { readConfig } = require('./config');
const { ObservationStream } = require('./events/stream');
const { createBridge, makeConsumer } = require('./kafka/consumer');
const { log } = require('./log');
const { ObservationStore } = require('./observations/store');

function main() {
  dotenv.config({ path: path.join(__dirname, '../.env'), quiet: true });
  let config;
  try {
    config = readConfig(process.env);
  } catch (error) {
    log('configuration_error', { reason: error.message });
    process.exitCode = 1;
    return;
  }

  const store = new ObservationStore();
  const stream = new ObservationStream();
  const bridge = createBridge(makeConsumer(config), store, stream);
  const app = createApp({ origin: config.origin, store, stream, bridge });
  const server = app.listen(config.port);
  let stopping = false;

  async function shutdown(reason) {
    if (stopping) return;
    stopping = true;
    log('shutting_down', { reason });
    const httpClosed = new Promise((resolve) => server.close(resolve));
    stream.close();
    try {
      await Promise.all([httpClosed, bridge.stop()]);
    } catch {
      log('shutdown_failed');
      process.exitCode = 1;
    }
  }

  server.once('listening', () => {
    log('http_listening', { port: config.port });
    bridge.start().catch(() => {
      process.exitCode = 1;
      return shutdown('consumer_worker_failed');
    });
  });
  server.once('error', (error) => {
    process.exitCode = 1;
    void shutdown(error.code === 'EADDRINUSE' ? 'port_in_use' : 'http_server_failed');
  });
  for (const signal of ['SIGTERM', 'SIGINT']) process.once(signal, () => shutdown(signal));
}

if (require.main === module) main();
