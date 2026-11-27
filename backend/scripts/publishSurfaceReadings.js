const path = require('node:path');
const dotenv = require('dotenv');
const { Kafka, Partitioners, logLevel } = require('kafkajs');
const { readConfig } = require('../src/config');

const TOPIC = 'fleetguard-labs_surface-readings';
const ROAD_ID = 'RD-012'; // Market Road is a hand-authored scenario; no GPS matching is involved.
const VEHICLES = ['SIM_001', 'SIM_002', 'SIM_003'];

// Compare each simulated pass at the same speed in both phases.
const SPEEDS_KMH = [28, 31, 30, 32, 29, 33, 30, 34, 31, 29, 32, 30];
const PROFILES = {
  before: {
    start: '2026-11-28T08:00:00Z',
    vibration: [0.31, 0.36, 0.29, 0.35, 0.32, 0.38, 0.30, 0.39, 0.34, 0.28, 0.37, 0.33],
  },
  after: {
    start: '2026-11-28T09:00:00Z',
    vibration: [0.06, 0.08, 0.05, 0.07, 0.06, 0.09, 0.05, 0.08, 0.07, 0.04, 0.08, 0.06],
  },
};

function createReadings(phase) {
  if (!Object.hasOwn(PROFILES, phase)) throw new Error('Expected before or after');
  const { start, vibration } = PROFILES[phase];
  const startMs = Date.parse(start);
  return vibration.map((vibrationRmsG, index) => ({
    event_type: 'synthetic_surface_reading',
    schema_version: '1.0',
    sample_id: ['synthetic', ROAD_ID, phase, String(index + 1).padStart(2, '0')].join('-'),
    road_id: ROAD_ID,
    simulated_vehicle_id: VEHICLES[index % VEHICLES.length],
    phase,
    observed_at: new Date(startMs + index * 5000).toISOString(),
    speed_kmh: SPEEDS_KMH[index],
    vibration_rms_g: vibrationRmsG,
    evidence_source: 'synthetic_hackathon_demo',
  }));
}

async function main(args) {
  const [phase] = args;
  if (args.length !== 1 || !Object.hasOwn(PROFILES, phase)) {
    console.error('Usage: node scripts/publishSurfaceReadings.js <before|after>');
    process.exitCode = 1;
    return;
  }
  dotenv.config({ path: path.join(__dirname, '../.env'), quiet: true });
  const { brokers, username, password } = readConfig(process.env);
  const kafka = new Kafka({
    clientId: 'roadgit-synthetic-surface-publisher',
    brokers,
    ssl: false,
    sasl: { mechanism: 'scram-sha-512', username, password },
    logLevel: logLevel.NOTHING,
    logCreator: () => () => {},
    retry: { retries: 3, initialRetryTime: 300 },
  });
  const producer = kafka.producer({ createPartitioner: Partitioners.DefaultPartitioner });
  const messages = createReadings(phase).map(reading => ({
    key: reading.road_id,
    value: JSON.stringify(reading),
  }));

  try {
    await producer.connect();
    await producer.send({ topic: TOPIC, acks: -1, messages });
    console.log(`Published ${messages.length} synthetic ${phase} readings for ${ROAD_ID} to ${TOPIC}.`);
  } catch {
    console.error('Kafka did not confirm publication. Check broker connectivity and topic write access.');
    process.exitCode = 1;
  } finally {
    await producer.disconnect();
  }
}

if (require.main === module) {
  main(process.argv.slice(2)).catch(() => {
    console.error('Surface publisher failed. Check backend Kafka configuration and producer connectivity.');
    process.exitCode = 1;
  });
}

module.exports = { createReadings };
