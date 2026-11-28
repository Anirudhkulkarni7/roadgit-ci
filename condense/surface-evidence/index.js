const { Kafka, Partitioners, logLevel } = require("kafkajs");

const INPUT_TOPIC = "fleetguard-labs_surface-readings";
const OUTPUT_TOPIC = "fleetguard-labs_road-assessments";
const GROUP_ID = "fleetguard-labs_surface_evidence_v1";

const ROAD_ID = "RD-012";
const REQUIRED_SAMPLES = 12;

const LIMITS = {
  elevatedBeforeG: 0.25,
  lowAfterG: 0.12,
  minimumReductionPct: 60,
};

for (const name of ["KAFKA_BROKERS", "KAFKA_USERNAME", "KAFKA_PASSWORD"]) {
  if (!process.env[name]) {
    throw new Error(`Missing required variable: ${name}`);
  }
}

const kafka = new Kafka({
  clientId: "fleetguard-surface-evidence",
  brokers: process.env.KAFKA_BROKERS.split(",").map((value) => value.trim()),
  ssl: false,
  sasl: {
    mechanism: "scram-sha-512",
    username: process.env.KAFKA_USERNAME,
    password: process.env.KAFKA_PASSWORD,
  },
  logLevel: logLevel.WARN,
  retry: { initialRetryTime: 300, retries: 8 },
});

const consumer = kafka.consumer({ groupId: GROUP_ID });

const producer = kafka.producer({
  createPartitioner: Partitioners.DefaultPartitioner,
});

// Legacy samples retain their original IDs and independent evidence.
// PR-linked samples are isolated by run ID; no new Kafka topic is required.
const MAX_RUNS = 100;
const RUN_TTL_MS = 60 * 60 * 1000;
const runs = new Map();

function createRun(event, now) {
  return {
    runId: event.run_id ?? null,
    repairPrId: event.repair_pr_id ?? null,
    readings: { before: new Map(), after: new Map() },
    published: { before: false, after: false, verification: false },
    sourceOffsets: { before: null, after: null },
    lastSeenAt: now,
  };
}

const legacy = createRun({}, 0);

function validCorrelation(event) {
  if (!Object.hasOwn(event, "run_id") && !Object.hasOwn(event, "repair_pr_id")) {
    return true;
  }
  return (
    typeof event.run_id === "string" &&
    /^[a-zA-Z0-9_-]{1,80}$/.test(event.run_id) &&
    Number.isSafeInteger(event.repair_pr_id) &&
    event.repair_pr_id > 0 &&
    typeof event.sample_id === "string" &&
    event.sample_id.startsWith(event.run_id + ":")
  );
}

function getRun(event, now = Date.now()) {
  if (!event.run_id) return legacy;

  for (const [id, run] of runs) {
    if (now - run.lastSeenAt >= RUN_TTL_MS) runs.delete(id);
  }

  let run = runs.get(event.run_id);
  if (!run) {
    if (runs.size >= MAX_RUNS) return null;
    run = createRun(event, now);
    runs.set(event.run_id, run);
  }
  if (run.repairPrId !== event.repair_pr_id) return null;
  run.lastSeenAt = now;
  return run;
}

function correlation(run) {
  return run.runId === null
    ? {}
    : { run_id: run.runId, repair_pr_id: run.repairPrId };
}

let accepted = 0;
let skipped = 0;
let stopping = false;

function validReading(event) {
  return (
    event &&
    event.schema_version === "1.0" &&
    event.event_type === "synthetic_surface_reading" &&
    event.evidence_source === "synthetic_hackathon_demo" &&
    event.road_id === ROAD_ID &&
    validCorrelation(event) &&
    (event.phase === "before" || event.phase === "after") &&
    typeof event.sample_id === "string" &&
    event.sample_id.length > 0 &&
    typeof event.simulated_vehicle_id === "string" &&
    event.simulated_vehicle_id.length > 0 &&
    typeof event.observed_at === "string" &&
    Number.isFinite(Date.parse(event.observed_at)) &&
    typeof event.vibration_rms_g === "number" &&
    Number.isFinite(event.vibration_rms_g) &&
    event.vibration_rms_g >= 0 &&
    event.vibration_rms_g <= 4 &&
    typeof event.speed_kmh === "number" &&
    Number.isFinite(event.speed_kmh) &&
    event.speed_kmh >= 0 &&
    event.speed_kmh <= 200
  );
}

function phaseComplete(run, phase) {
  const samples = [...run.readings[phase].values()];

  if (samples.length !== REQUIRED_SAMPLES) {
    return false;
  }

  const perVehicle = new Map();

  for (const sample of samples) {
    const id = sample.simulated_vehicle_id;
    perVehicle.set(id, (perVehicle.get(id) || 0) + 1);
  }

  return (
    perVehicle.size === 3 &&
    [...perVehicle.values()].every((count) => count === 4)
  );
}

function metrics(run, phase) {
  const samples = [...run.readings[phase].values()];
  const values = samples.map((event) => event.vibration_rms_g);
  const round = (number) => Math.round(number * 10000) / 10000;

  return {
    sample_count: values.length,
    simulated_vehicle_count: new Set(samples.map((x) => x.simulated_vehicle_id))
      .size,
    mean_vibration_rms_g: round(
      values.reduce((sum, value) => sum + value, 0) / values.length,
    ),
    min_vibration_rms_g: Math.min(...values),
    max_vibration_rms_g: Math.max(...values),
  };
}

async function emit(event) {
  await producer.send({
    topic: OUTPUT_TOPIC,
    messages: [
      {
        key: event.run_id ?? ROAD_ID,
        value: JSON.stringify(event),
      },
    ],
  });

  console.log(
    `[FleetGuard Surface] Published ${event.event_type} ` +
      `(${event.phase || event.verification_result}) run=${event.run_id ?? "legacy"}`,
  );
}

async function publishReadyResults(run, publish = emit) {
  const { published, sourceOffsets } = run;
  const suffix = run.runId === null ? "synthetic-v1" : "run:" + run.runId;
  for (const phase of ["before", "after"]) {
    if (!phaseComplete(run, phase) || published[phase]) {
      continue;
    }

    const measured = metrics(run, phase);

    const elevated =
      phase === "before"
        ? measured.mean_vibration_rms_g >= LIMITS.elevatedBeforeG
        : measured.mean_vibration_rms_g > LIMITS.lowAfterG;

    await publish({
      schema_version: "1.0",
      ...correlation(run),
      event_type: "road_assessment",
      assessment_id: `${ROAD_ID}:${phase}:${suffix}`,
      road_id: ROAD_ID,
      phase,
      assessment_status: elevated
        ? "elevated_vibration_in_demo"
        : "low_vibration_in_demo",
      metrics: measured,
      thresholds: LIMITS,
      evidence_source: "synthetic_hackathon_demo",
      evidence_quality: "synthetic_only",
      physical_pothole_confirmed: false,
      source: sourceOffsets[phase],
      processed_at: new Date().toISOString(),
    });

    published[phase] = true;
  }

  if (
    !phaseComplete(run, "before") ||
    !phaseComplete(run, "after") ||
    published.verification
  ) {
    return;
  }

  const before = metrics(run, "before");
  const after = metrics(run, "after");

  const reductionPct =
    before.mean_vibration_rms_g === 0
      ? null
      : Math.round(
          ((before.mean_vibration_rms_g - after.mean_vibration_rms_g) /
            before.mean_vibration_rms_g) * 10000,
        ) / 100;

  const result =
    before.mean_vibration_rms_g < LIMITS.elevatedBeforeG
      ? "insufficient_evidence"
      : after.mean_vibration_rms_g <= LIMITS.lowAfterG &&
          reductionPct >= LIMITS.minimumReductionPct
        ? "passed"
        : "failed";

  await publish({
    schema_version: "1.0",
    ...correlation(run),
    event_type: "road_ci_verification",
    verification_id: run.runId === null
      ? `${ROAD_ID}:synthetic-before-after:v1`
      : `${ROAD_ID}:verification:run:${run.runId}`,
    road_id: ROAD_ID,
    verification_result: result,
    before,
    after,
    reduction_percent: reductionPct,
    thresholds: LIMITS,
    evidence_source: "synthetic_hackathon_demo",
    evidence_quality: "synthetic_only",
    physical_repair_verified: false,
    note: "Synthetic before/after sensor comparison only; not proof of a physical road repair.",
    input_sources: sourceOffsets,
    processed_at: new Date().toISOString(),
  });

  published.verification = true;
}

async function start() {
  console.log(
    "[FleetGuard Surface] Starting synthetic road evidence processor",
  );

  await producer.connect();
  await consumer.connect();

  await consumer.subscribe({
    topic: INPUT_TOPIC,
    fromBeginning: false,
  });

  console.log(`[FleetGuard Surface] Listening to ${INPUT_TOPIC}`);

  await consumer.run({
    eachMessage: async ({ topic, partition, message }) => {
      let event;

      try {
        event = JSON.parse(message.value?.toString() || "");
      } catch {
        skipped++;
        return;
      }

      if (!validReading(event)) {
        skipped++;
        return;
      }

      // A single replica and one Kafka key per run keep its readings together.
      if (event.run_id && message.key?.toString() !== event.run_id) {
        skipped++;
        return;
      }
      const run = getRun(event);
      if (!run) {
        skipped++;
        return;
      }
      const samples = run.readings[event.phase];

      if (!samples.has(event.sample_id) && samples.size < REQUIRED_SAMPLES) {
        samples.set(event.sample_id, event);

        run.sourceOffsets[event.phase] = {
          topic,
          partition,
          offset: message.offset,
        };

        accepted++;
      }

      // Also retries pending output on duplicate delivery.
      await publishReadyResults(run);

      if (accepted === 1 || accepted % 6 === 0) {
        console.log(
          `[FleetGuard Surface] Accepted ${accepted} distinct ` +
            `samples; skipped ${skipped}`,
        );
      }
    },
  });
}

async function shutdown(signal) {
  if (stopping) return;
  stopping = true;

  console.log(`[FleetGuard Surface] Shutting down on ${signal}`);

  await consumer.disconnect();
  await producer.disconnect();
}

process.once("SIGINT", () => {
  shutdown("SIGINT").catch(console.error);
});

process.once("SIGTERM", () => {
  shutdown("SIGTERM").catch(console.error);
});

start().catch(async (error) => {
  console.error("[FleetGuard Surface] Startup failed:", error.message);

  await shutdown("startup error").catch(console.error);
  process.exitCode = 1;
});
