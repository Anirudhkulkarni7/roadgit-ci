# ROAD.GIT CI — Technical Architecture

**FleetGuard Labs (CFG-254W)** · Configure 2026 · November 2026

This document describes the implementation currently committed to this repository, not an envisioned production system.

## 1. High-level architecture

```mermaid
flowchart TB
  subgraph A["Vehicle telemetry path — simulated"]
    VS["Condense FleetGuard Vehicle Simulator<br/>5 synthetic trucks"] --> RAW["Kafka<br/>fleetguard-labs_raw-events"]
    RAW --> VT["Condense Road Signals<br/>JavaScript transform"]
    VT --> NORMAL["Kafka<br/>fleetguard-labs_road-signals"]
  end
  subgraph B["Synthetic road-surface evidence path"]
    PUB["Node.js demo publisher<br/>12 before + 12 after, RD-012"] --> IN["Kafka<br/>fleetguard-labs_surface-readings"]
    IN --> ST["Condense Surface Evidence<br/>JavaScript transform"]
    ST --> OUT["Kafka<br/>fleetguard-labs_road-assessments"]
  end
  NORMAL --> VC["Node.js vehicle consumer<br/>fleetguard-labs_backend_v1"]
  OUT --> EC["Node.js assessment consumer<br/>fleetguard-labs_assessment_backend_v1"]
  VC --> API["Express REST + SSE"]
  EC --> API
  EC --> ES[("Local evidence snapshot JSON")]
  UI["React / Vite frontend"] <-->|"HTTP / SSE"| API
  UI <-->|"demo PR actions"| PR["Express Repair PR API"]
  PR --> PS[("Local repair-prs JSON")]
```

**Condense performs the real streaming transformations and threshold-based assessment.** The Node.js app consumes **already-processed** events, maintains a read model and provides a demo workflow. Two Kafka pipelines are independent; no code currently joins the vehicle's GPS positions with the illustrative road map.

## 2. Vehicle telemetry

- The organizer's Condense simulator emits `fleet_telemetry` events for five synthetic truck IDs.
- Source topic: `fleetguard-labs_raw-events`.
- Running Condense processor: `FleetGuard Road Processor`; source backup at [condense/road-signals/index.js](condense/road-signals/index.js).
- Normalization validates vehicle ID, timestamp, latitude/longitude and nonnegative speed; invalid/non-telemetry events are ignored.
- Output topic: `fleetguard-labs_road-signals`; output type `vehicle_observation`.
- Output retains `observation_id`, `asset_id`, `observed_at`, `processed_at`, location, speed and Kafka source partition/offset.
- **Evidence status:** `telemetry_only`; **surface condition:** `unknown`; `pothole_detected: false` is not an indication that the road is healthy.
- Backend group `fleetguard-labs_backend_v1` consumes this stream; the latest vehicle states and bounded observation history are held in memory, with SSE `event: observation` for React.
- The frontend queries `/api/vehicles` and `/api/summary` and receives updates from `/api/events`. Reconnection and stale-data states are represented in the UI.

## 3. Synthetic surface evidence and Road CI

- Generator: [backend/scripts/publishSurfaceReadings.js](backend/scripts/publishSurfaceReadings.js).
- Intended demo road: **RD-012 Market Road**, whose location is an **illustrative application fixture**, not an actual GPS-based road classification.
- Input topic: `fleetguard-labs_surface-readings`.
- Input type: `synthetic_surface_reading`, with `sample_id`, `road_id`, simulated vehicle ID, `phase`, timestamp, speed, `vibration_rms_g` and `evidence_source: synthetic_hackathon_demo`.
- The script sends **12 before** and **12 after** samples across **3 simulated vehicle IDs**, with four readings per vehicle per phase. Sample IDs and timestamps are fixed for reproducibility of the values.
- Running Condense processor: `FleetGuard Surface Processor`; source backup at [condense/surface-evidence/index.js](condense/surface-evidence/index.js).
- It validates schema, road ID, numeric limits, timestamp, provenance and phase, deduplicates by sample ID **in memory** and waits for 12 valid samples from three simulated vehicles per phase.
- It emits separate `road_assessment` events for before and after phases, then `road_ci_verification` when both complete.
- Output topic: `fleetguard-labs_road-assessments`.

### Verification rule

The current demonstration thresholds in Condense are:

| Condition | Threshold |
| --- | --- |
| Elevated before mean | At least **0.25 g RMS** |
| Low after mean | At most **0.12 g RMS** |
| Minimum reduction | At least **60%** |

If the before mean is below 0.25, the code reports `insufficient_evidence`. Otherwise, `passed` requires both the low after mean and minimum reduction. Other completed comparisons report `failed`. Incomplete sets do not emit verification.

**Verified synthetic test:** 0.335 g RMS before; 0.0658 g RMS after; 80.36% reduction; `passed`. These are computed Condense output values, **not measurements of a real road or verification of physical repairs**.

**Current limitation:** The processor uses fixed `RD-012`, constant assessment IDs and process-local maps. New PR-specific and repeatable CI runs are **not implemented**. Restarting the processor loses in-memory sample state; republishing an already processed fixed dataset does not create a new distinct CI run.

## 4. Backend read models and HTTP API

The Express application starts in [backend/src/server.js](backend/src/server.js). Kafka consumers are implemented in [backend/src/kafka/consumer.js](backend/src/kafka/consumer.js).

| Group ID | Input topic | State |
| --- | --- | --- |
| `fleetguard-labs_backend_v1` | `fleetguard-labs_road-signals` | Latest five simulated vehicles + bounded in-memory observations |
| `fleetguard-labs_assessment_backend_v1` | `fleetguard-labs_road-assessments` | Snapshot persisted in `backend/data/road-evidence.json` |

The assessment consumer subscribes with `fromBeginning: true` on first membership, allowing capture of still-retained messages. It writes accepted events to the snapshot before acknowledging them and deduplicates by event ID. The local snapshot survives backend restarts, but is not a multi-node datastore.

Key endpoints:

- `GET /health`: **vehicle** consumer connection only.
- `GET /api/summary`, `/api/vehicles`, `/api/observations` and `/api/events`: telemetry.
- `GET /api/road-evidence`: assessment snapshot list and **assessment** consumer status.
- `GET /api/road-evidence/:roadId`: before, after and verification fields; missing roads return 404, absent phases can be `null`.
- `GET /api/repair-prs` and `GET /api/repair-prs/:id`.
- `POST /api/repair-prs`; `POST /api/repair-prs/:id/approve`; `POST /api/repair-prs/:id/complete`.

These APIs are **not publicly hosted or authenticated**; never expose demo mutations openly on the Internet.

## 5. Repair Pull Request workflow

```mermaid
stateDiagram-v2
  [*] --> Proposed: Create valid demo PR
  Proposed --> Approved: Approve proposal
  Approved --> Completed: Mark demo work complete
```

- A demo PR stores its title, agency, road ID, description, planned work-window dates and timestamped status history in `backend/data/repair-prs.json`.
- The backend validates four supported demo road IDs, allowed status transitions and work-window dates.
- Proposed/Approved PRs for the **same road** cannot have overlapping windows; completed PRs no longer block those dates.
- The sample/illustrative PR queue remains separate from real persisted demo PRs.
- Clicking **View independent Road CI result** navigates to the road's separately computed synthetic assessment.
- **This link is navigation, not causation:** marking a demo repair completed does not publish readings or start Condense processing, and does not make the synthetic CI result specific to that PR.

## 6. Reliability, sandbox constraints and security

- Kafka topics were configured with **2 partitions, replication factor 1, and approximately 30-minute retention** in the hackathon environment. These are demo settings; do not rely on long-term retention.
- Condense JavaScript processors run as deployed containers. They use **in-memory state**, which is lost on restart or redeployment.
- Condense application source under `condense/` and deployed applications are **separate copies**; local edits alone do not update a deployment.
- Kafka client configuration uses organizer-assigned SASL mechanism `scram-sha-512` and `ssl:false`, matching the sandbox's **SASL_PLAINTEXT** setup. The connection is not encrypted; avoid using it for real sensitive data.
- Credentials belong only in local `backend/.env` and private Condense connector settings. `.env`, `node_modules`, `backend/data` and generated builds are ignored by Git.
- The Kafka secret exposed in a development screenshot **requires authorized rotation**, with coordinated updates to all deployed applications and the local backend. Do not include secrets in screenshots, video, source or submitted documentation.
- Frontend: local React/Vite with a development proxy to Express; no public production hosting is asserted.
- The four road fixtures, status badges, historical CI examples, locations and sample charts are intentionally illustrative.

## 7. Future development — not yet implemented

1. Create unique verification/run IDs and safely trigger **new** sensor batches for a specific demo PR.
2. Extend Condense to correlate before/after evidence by `road_id`, `run_id` and eligible repair stage.
3. Add durable stream-processor state and robust deduplication across restarts.
4. Add credible physical sensors, road-coordinate matching, ground truth and production authentication/authorization.
5. Scale independent evidence collection and CI to all four road segments.

See [README.md](README.md) for setup and [AI_USAGE.md](AI_USAGE.md) for provenance.
