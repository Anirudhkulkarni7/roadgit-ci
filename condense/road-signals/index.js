
const { Kafka, Partitioners, logLevel } = require("kafkajs");

const INPUT_TOPIC = "fleetguard-labs_raw-events";
const OUTPUT_TOPIC = "fleetguard-labs_road-signals";
const GROUP_ID = "fleetguard-labs_road_signals_v1";

const requiredEnvs = [
  "KAFKA_BROKERS",
  "KAFKA_USERNAME",
  "KAFKA_PASSWORD",
];

for (const name of requiredEnvs) {
  if (!process.env[name]) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
}

const kafka = new Kafka({
  clientId: "fleetguard-road-signals",
  brokers: process.env.KAFKA_BROKERS.split(",").map((broker) =>
    broker.trim()
  ),
  ssl: false,
  sasl: {
    mechanism: "scram-sha-512",
    username: process.env.KAFKA_USERNAME,
    password: process.env.KAFKA_PASSWORD,
  },
  logLevel: logLevel.WARN,
  retry: {
    initialRetryTime: 300,
    retries: 8,
  },
});

const consumer = kafka.consumer({ groupId: GROUP_ID });
const producer = kafka.producer({
  createPartitioner: Partitioners.DefaultPartitioner,
});

let processedCount = 0;
let skippedCount = 0;

function createRoadSignal(event) {
  if (!event || event.event_type !== "fleet_telemetry") {
    return null;
  }

  const latitude = Number(event.gps?.latitude);
  const longitude = Number(event.gps?.longitude);
  const speed = Number(event.speed_kmh);
  const accuracy = Number(event.gps?.accuracy_m);

  const validGps =
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180;

  const validSpeed = Number.isFinite(speed) && speed >= 0;
  const validTimestamp =
    typeof event.timestamp === "string" &&
    Number.isFinite(Date.parse(event.timestamp));

  if (!event.asset_id || !validGps || !validSpeed || !validTimestamp) {
    return null;
  }

  return {
    schema_version: "1.0",
    event_type: "vehicle_observation",
    observation_id: `${event.asset_id}:${event.timestamp}`,
    asset_id: event.asset_id,
    observed_at: event.timestamp,
    processed_at: new Date().toISOString(),

    location: {
      latitude,
      longitude,
      accuracy_m: Number.isFinite(accuracy) ? accuracy : null,
    },

    speed_kmh: speed,

    // Vehicle telemetry alone cannot establish road damage.
    evidence_status: "telemetry_only",
    road_surface_condition: "unknown",
    pothole_detected: false,
  };
}

async function start() {
  console.log("[FleetGuard] Starting Road Signals processor");

  await producer.connect();
  console.log("[FleetGuard] Kafka producer connected");

  await consumer.connect();
  console.log("[FleetGuard] Kafka consumer connected");

  await consumer.subscribe({
    topic: INPUT_TOPIC,
    fromBeginning: false,
  });

  console.log(`[FleetGuard] Listening to ${INPUT_TOPIC}`);

  await consumer.run({
    eachMessage: async ({ topic, partition, message }) => {
      let event;

      try {
        event = JSON.parse(message.value?.toString() || "");
      } catch {
        skippedCount++;
        console.warn("[FleetGuard] Skipping invalid JSON");
        return;
      }

      const signal = createRoadSignal(event);

      if (!signal) {
        skippedCount++;
        return;
      }

      const output = {
        ...signal,
        source: {
          topic,
          partition,
          offset: message.offset,
        },
      };

      // Let KafkaJS retry if sending fails.
      await producer.send({
        topic: OUTPUT_TOPIC,
        messages: [
          {
            key: String(signal.asset_id),
            value: JSON.stringify(output),
          },
        ],
      });

      processedCount++;

      if (processedCount === 1 || processedCount % 25 === 0) {
        console.log(
          `[FleetGuard] Published ${processedCount} observations; ` +
            `skipped ${skippedCount}`
        );
      }
    },
  });
}

async function shutdown(signal) {
  console.log(`[FleetGuard] Received ${signal}; shutting down`);

  await consumer.disconnect();
  await producer.disconnect();

  process.exit(0);
}

process.once("SIGINT", () => {
  shutdown("SIGINT").catch(console.error);
});

process.once("SIGTERM", () => {
  shutdown("SIGTERM").catch(console.error);
});

start().catch((error) => {
  console.error("[FleetGuard] Startup failed:", error);
  process.exitCode = 1;
});
