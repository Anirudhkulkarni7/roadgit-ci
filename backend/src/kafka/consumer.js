const { setTimeout: sleep } = require('node:timers/promises');
const { Kafka, logLevel } = require('kafkajs');
const { log } = require('../log');
const { parseObservation } = require('../observations/validation');
const { parseEvidence } = require('../evidence/validation');
const { SnapshotError } = require('../evidence/store');

const TOPIC = 'fleetguard-labs_road-signals';
const GROUP_ID = 'fleetguard-labs_backend_v1';
const ASSESSMENT_TOPIC = 'fleetguard-labs_road-assessments';
const ASSESSMENT_GROUP_ID = 'fleetguard-labs_assessment_backend_v1';
const SESSION_TIMEOUT = 30_000;

function makeConsumer(config, groupId = GROUP_ID) {
  const kafka = new Kafka({
    clientId: 'roadgit-ci-backend',
    brokers: config.brokers,
    ssl: false,
    sasl: { mechanism: 'scram-sha-512', username: config.username, password: config.password },
    logLevel: logLevel.NOTHING,
    logCreator: () => () => {}, // KafkaJS diagnostics can include broker-supplied text.
    retry: { retries: 3, initialRetryTime: 300 },
  });
  return kafka.consumer({
    groupId,
    allowAutoTopicCreation: false,
    sessionTimeout: SESSION_TIMEOUT,
    // The bridge owns restarts after KafkaJS exhausts its per-operation retries.
    retry: { restartOnFailure: async () => false },
  });
}

function failureCategory(error) {
  for (let cause = error; cause; cause = cause.cause) {
    if (cause instanceof SnapshotError) return 'snapshot_unavailable';
    if (cause.name === 'KafkaJSSASLAuthenticationError') return 'authentication_failed';
    if (['TOPIC_AUTHORIZATION_FAILED', 'GROUP_AUTHORIZATION_FAILED'].includes(cause.type)) {
      return 'authorization_failed';
    }
    if (cause.type === 'UNKNOWN_TOPIC_OR_PARTITION') return 'topic_unavailable';
    if (['KafkaJSConnectionError', 'KafkaJSConnectionClosedError'].includes(cause.name)) {
      return 'broker_unreachable';
    }
  }
  return 'consumer_failed';
}

function createBridge(consumer, store, stream) {
  return createConsumerBridge(consumer, {
    topic: TOPIC, fromBeginning: false, parse: parseObservation, skipLog: 'observations_skipped',
    accept(observation) {
      if (store.add(observation)) stream.publish(observation);
    },
  });
}

function createAssessmentBridge(consumer, store) {
  return createConsumerBridge(consumer, {
    topic: ASSESSMENT_TOPIC, fromBeginning: true, parse: parseEvidence, skipLog: 'road_evidence_skipped',
    prepare: () => store.restore(),
    accept: event => store.add(event),
  });
}

function createConsumerBridge(consumer, { topic, fromBeginning, prepare, parse, accept, skipLog }) {
  const controller = new AbortController();
  const { signal } = controller;
  const { events } = consumer;
  let state = 'disconnected';
  let error = null;
  let lastContact = 0;
  let retryMs = 1000;
  let skipped = 0;
  let worker;
  let finishAttempt;

  function joined() {
    if (signal.aborted) return;
    if (state !== 'connected') log('kafka_connected', { topic });
    state = 'connected';
    error = null;
    lastContact = Date.now();
    retryMs = 1000;
  }
  consumer.on(events.GROUP_JOIN, joined);
  consumer.on(events.HEARTBEAT, () => {
    if (state === 'connected' || state === 'request_timeout') joined();
  });
  consumer.on(events.REQUEST_TIMEOUT, () => {
    if (state === 'connected') state = 'request_timeout';
  });
  consumer.on(events.REBALANCING, () => { state = 'rebalancing'; });
  consumer.on(events.DISCONNECT, () => { state = 'disconnected'; });
  consumer.on(events.CRASH, ({ payload }) => {
    state = 'disconnected';
    finishAttempt?.(payload.error);
  });

  async function eachMessage({ message }) {
    const record = parse(message.value);
    if (!record) {
      skipped++;
      if (skipped === 1 || skipped % 100 === 0) log(skipLog, { skipped });
      return;
    }
    await accept(record);
  }

  async function consume() {
    while (!signal.aborted) {
      state = 'connecting';
      const ended = new Promise((resolve) => { finishAttempt = resolve; });
      try {
        if (prepare) await prepare();
        if (signal.aborted) break;
        await consumer.connect();
        if (signal.aborted) break;
        await consumer.subscribe({ topic, fromBeginning });
        if (signal.aborted) break;
        await consumer.run({ eachMessage });
        const crash = await ended;
        if (crash) error = failureCategory(crash);
      } catch (failure) {
        error = failureCategory(failure);
      } finally {
        finishAttempt = undefined;
        state = 'disconnected';
        try {
          await consumer.disconnect();
        } catch (failure) {
          if (signal.aborted) throw failure;
          error ??= failureCategory(failure);
        }
      }
      if (!signal.aborted) {
        state = 'retrying';
        log('kafka_retry', { topic, error, retry_ms: retryMs });
        await sleep(retryMs, undefined, { signal }).catch((failure) => {
          if (!signal.aborted) throw failure;
        });
        retryMs = Math.min(retryMs * 2, 30_000);
      }
    }
  }

  return {
    start() {
      worker ??= consume();
      return worker;
    },
    async stop() {
      controller.abort();
      finishAttempt?.();
      await worker;
    },
    status() {
      let current = state;
      if (signal.aborted) current = 'stopped';
      else if (state === 'connected' && Date.now() - lastContact >= SESSION_TIMEOUT) current = 'heartbeat_expired';
      return { state: current, connected: current === 'connected', error };
    },
  };
}

module.exports = { makeConsumer, createBridge, createAssessmentBridge, ASSESSMENT_GROUP_ID };
