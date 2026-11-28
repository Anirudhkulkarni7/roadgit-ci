const path = require('node:path');
const dotenv = require('dotenv');
const { Kafka, Partitioners, logLevel } = require('kafkajs');
const { publishRun } = require('../scripts/publishSurfaceReadings');
const { createApp } = require('./app');
const { readConfig } = require('./config');
const { ObservationStream } = require('./events/stream');
const { createBridge, createAssessmentBridge, makeConsumer, ASSESSMENT_GROUP_ID } = require('./kafka/consumer');
const { EvidenceStore } = require('./evidence/store');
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
  const evidence = new EvidenceStore(path.join(__dirname, '../data/road-evidence.json'));
  const assessmentBridge = createAssessmentBridge(makeConsumer(config, ASSESSMENT_GROUP_ID), evidence);
  const kafka = new Kafka({
    clientId: 'roadgit-ci-verification-publisher',
    brokers: config.brokers, ssl: false,
    sasl: { mechanism: 'scram-sha-512', username: config.username, password: config.password },
    logLevel: logLevel.NOTHING, logCreator: () => () => {},
    connectionTimeout: 5000, requestTimeout: 10000,
    retry: { retries: 2, initialRetryTime: 300 },
  });
  async function publish(run) {
    const producer = kafka.producer({
      createPartitioner: Partitioners.DefaultPartitioner, allowAutoTopicCreation: false,
    });
    try {
      await producer.connect();
      return await publishRun(producer, run);
    } finally {
      await producer.disconnect().catch(() => log('verification_producer_disconnect_failed'));
    }
  }
  const app = createApp({ origin: config.origin, store, stream, bridge, evidence, assessmentBridge, publish });
  const server = app.listen(config.port);
  let stopping = false;

  async function shutdown(reason) {
    if (stopping) return;
    stopping = true;
    log('shutting_down', { reason });
    const httpClosed = new Promise((resolve) => server.close(resolve));
    stream.close();
    const results = await Promise.allSettled([httpClosed, bridge.stop(), assessmentBridge.stop()]);
    if (results.some(result => result.status === 'rejected')) {
      log('shutdown_failed');
      process.exitCode = 1;
    }
  }

  server.once('listening', () => {
    log('http_listening', { port: config.port });
    assessmentBridge.start().catch(() => log('assessment_worker_failed'));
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
