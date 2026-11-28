# ROAD.GIT CI — Technical Architecture

**FleetGuard Labs (CFG-254W)** · Configure 2026 · November 2026

## 1. Actual deployed architecture

```mermaid
flowchart TB
  subgraph T["Simulated vehicle telemetry"]
    VS["Condense FleetGuard Vehicle Simulator"] --> RAW["Kafka: fleetguard-labs_raw-events"]
    RAW --> VT["Condense FleetGuard Road Processor"]
    VT --> NORMAL["Kafka: fleetguard-labs_road-signals"]
  end
  subgraph S["Synthetic surface evidence"]
    PUB["Node publisher: 12 before + 12 after"]
    PUB --> IN["Kafka: fleetguard-labs_surface-readings"]
    IN --> ST["Condense FleetGuard Surface Processor v1.1.0"]
    ST --> OUT["Kafka: fleetguard-labs_road-assessments"]
  end
  NORMAL --> VC["Node vehicle consumer"]
  OUT --> EC["Node assessment consumer"]
  EC --> ES[("Local evidence JSON: independent + run-specific")]
  VC --> API["Express REST / SSE"]
  EC --> API
  ES --> API
  UI["React command center"] <-->|"HTTP / SSE"| API
  API --> PR["Repair PR lifecycle"]
  PR --> PS[("Local repair PR JSON")]
  PR -->|"Eligible RD-012 completion: persisted run"| PUB
```

Three deployed Condense connectors, four assigned Kafka topics. The vehicle stream and synthetic surface stream are independent: **no GPS-to-road matching or physical pothole classification**. The real calculation and verification happen inside Condense, not in the dashboard.

## 2. Vehicle stream

- Organizer Fleet Tracking And Management simulator: five simulated truck IDs, approximately one-second emission interval.
- Road Signals processor validates and normalizes `fleet_telemetry` into `vehicle_observation` (ID, asset, timestamps, GPS, speed, source topic/partition/offset).
- `telemetry_only`, `unknown` and `pothole_detected: false` do not establish road condition. UI uses Not assessed and GPS & speed only.
- Consumer group `fleetguard-labs_backend_v1` stores latest vehicle observations and bounded history in memory. Session counts reset on backend restart.
- React uses /api/events (named ready and observation SSE events), /api/summary and /api/vehicles. Five-second maintenance tick detects no advancing SSE event for 15 seconds, reopens the stream and polls REST snapshots while recovering. A new handshake requests a snapshot; newer observations are retained against stale responses. Fresh SSE progress restores Live and stops routine fallback polling. Genuine Kafka failure and 60-second stale readings remain visible. A quiet fleet can also trigger fallback.

## 3. Repair workflow and correlated CI

```mermaid
sequenceDiagram
  participant E as Engineer / React
  participant B as Express / local state
  participant K as Kafka
  participant C as Condense Surface Evidence
  E->>B: Create valid repair proposal
  B->>B: Check same-road active date conflicts
  E->>B: Approve PR
  E->>B: Complete RD-012 with synthetic profile
  B->>B: Persist Completed + unique run ID
  B->>K: Publish 24 correlated samples
  K->>C: Consume keyed readings
  C->>C: Validate, deduplicate, aggregate, compare
  C->>K: Before / after assessments + verdict
  K->>B: Consume and persist matching evidence
  E->>B: Poll PR verification
  B-->>E: Recorded verdict + provenance
```

The lifecycle is Proposed → Approved → Completed, with dated history. Proposed and Approved PRs on the same road cannot overlap (inclusive dates); Completed PRs no longer block a window. Four illustrative roads are accepted for proposals; only RD-012 triggers linked synthetic CI. Existing completed PRs without a run remain not_started. The independent road evidence link is not a PR result.

At completion, the backend atomically saves the run with its unique ID, PR ID, road ID, start time, scenario and publication state before attempting publication. Kafka acknowledgement is not a passing CI result. The generator creates **both** synthetic before and after datasets at this point. Each run has stable sample IDs and timestamps across retries, 12 readings per phase, three simulated sensor IDs, four readings per ID. These are not the five GPS trucks.

The Condense v1.1.0 app (one replica) consumes `fleetguard-labs_surface-readings` using group `fleetguard-labs_surface_evidence_v1`. It validates road/schema/phase/measurement and correlation fields, requires Kafka key = run ID for linked readings, isolates run state and deduplicates sample IDs. It accepts the legacy independent format separately. It emits two `road_assessment` events and one `road_ci_verification` for complete phases; linked output carries run_id and repair_pr_id with distinct event IDs. Each output records source evidence/provenance.

| Rule | Synthetic threshold |
| --- | --- |
| Elevated baseline | >= 0.25 g RMS |
| Low after mean | <= 0.12 g RMS |
| Minimum reduction | >= 60% |

A low baseline yields insufficient_evidence; otherwise the latter two thresholds must both pass. A zero baseline yields no defined percentage. Incomplete samples do not emit a verdict.

| Profile | Before | After | Reduction | Recorded live verdict |
| --- | ---: | ---: | ---: | --- |
| improved | 0.335 | 0.0658 | 80.36% | passed |
| unimproved | 0.335 | 0.335 | 0% | failed |
| low_baseline | 0.0658 | 0.0658 | 0% | insufficient_evidence |

These are synthetic demo values, not field measurements or engineering standards.

## 4. Backend state and API

- Assessment group `fleetguard-labs_assessment_backend_v1` captures retained output and writes accepted evidence to `backend/data/road-evidence.json`. Legacy road snapshots and run snapshots are separate; event IDs deduplicate accepted records. Matching road, run and PR identity are required for linked results.
- Repair state lives in `backend/data/repair-prs.json`; both snapshots are local, ignored by Git and survive backend restart.
- GET /health describes vehicle connectivity only. GET /api/summary, /api/vehicles, /api/observations and /api/events expose telemetry.
- GET /api/road-evidence and /api/road-evidence/:roadId expose independent evidence and assessment consumer health.
- GET /api/repair-prs and /api/repair-prs/:id list/read saved PRs; POST /api/repair-prs creates, /:id/approve approves, /:id/complete completes with an optional synthetic profile.
- GET /api/repair-prs/:id/verification reports run, evidence, status and assessment Kafka state. POST /api/repair-prs/:id/verification/retry resends the same eligible run.
- Publication states distinguish queued, publishing, running, awaiting_retry (after 60 seconds without result), publish_failed and unavailable. Terminal verdicts require matching Condense output. Explicit retry does not override the verdict. Legacy PRs and unsupported roads are distinguished.
- React polls linked verification approximately every 2.5 seconds; renders recorded stages, measures, provenance and terminal verdict. A newly observed completion may open a dismissible result dialog; historical first reads do not normally trigger it. Illustrative runs are labeled separately.

## 5. Operational constraints

The four Kafka topics have organizer-managed short retention (about 30 minutes), two partitions and replication factor one. The two Node consumers and three deployed connectors use the assigned team resources. Do not run duplicate backend instances with shared groups. Condense applications are independently published from the source backups; local editing does not redeploy them.

The surface processor is process-local with a 100-run cap and one-hour idle expiry. It deduplicates during its lifetime and can retry output on duplicate input, but processor restart, replay and retention loss can interrupt recovery. Exactly-once processing and production durable state are not guaranteed.

SASL_PLAINTEXT/SCRAM-SHA-512 is the organizer configuration; it is not encrypted transport. Keep credentials in local environment and private connector settings. The app is a local unauthenticated demo, not an Internet-exposed production system. Final security clearance and organizer-approved jury access are required before public submission.

## 6. Validation and next steps

Live checks: independent evidence, passed/failed/insufficient linked runs, isolated results across backend restart, SSE recovery, REST fallback, return to SSE and a newly triggered passing result dialog. Participant's final automated report at `0dc727c`: 24 backend, 5 processor and 4 frontend tests, lint/build passed.

Remaining submission work: clean-install reproducibility, final browser behavior checks, diagram/pipeline image, verified jury access, demo and disclosures. Production roadmap: calibrated sensors, real geospatial matching, multi-road support, durable state, authenticated workflows, field validation.

See [README.md](README.md) for setup and [AI_USAGE.md](AI_USAGE.md) for provenance.
