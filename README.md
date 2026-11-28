# ROAD.GIT CI

**Cars detect it. Engineers fix it. Cars verify it.**

**Configure 2026 — Zeliot × Condense Hackathon** · **FleetGuard Labs** · **Team CFG-254W** · Connected Vehicle Insights

ROAD.GIT CI is a **hackathon prototype** exploring a GitHub-inspired workflow for road maintenance: collect simulated vehicle observations, assess synthetic road-surface evidence through Condense, manage demo repair pull requests (PRs), and inspect independently generated Road CI verification results.

> **Accuracy note:** Five trucks generate *simulated* GPS/speed telemetry. They do not measure potholes. The separate synthetic surface-sensor demo produces Condense-processed evidence for **RD-012 Market Road only**. The four road-map segments and sample CI runs are illustrative. **No physical pothole or road repair has been verified**, and completing a PR does **not** start a new CI run.

## What's implemented

| Area | Actual behavior |
| --- | --- |
| Connected-vehicle stream | Condense FleetGuard Vehicle Simulator produces telemetry for five simulated trucks; a deployed Condense JavaScript transform validates and normalizes the events. |
| Live vehicle dashboard | Node.js consumes processed events; React shows vehicle position, speed, timestamps and connection status, with SSE updates. Surface condition remains `unknown`. |
| Road map | Four **illustrative** segments: RD-012 Market Road, RD-008 Station Road, RD-021 Lake Road and RD-035 Park Avenue. Road labels, map markers and example statuses are not live geospatial diagnoses. |
| Synthetic road evidence | Script publishes 12 before and 12 after readings for RD-012. Condense evaluates evidence quality, mean vibration and threshold-based before/after comparison. |
| Road CI | Condense produces two `road_assessment` events and one `road_ci_verification` event; backend persists and exposes the actual results. Current recorded synthetic test: **0.335 g RMS before**, **0.0658 g RMS after**, **80.36% reduction**, **passed**. |
| Repair PR workflow | Persisted demo PRs: create → approve → mark demo work completed, with dated audit history, validation and same-road overlapping work-window conflict detection. |
| Navigation & demo scenarios | Interactive React screens for Live Road Health, Repair Pull Requests and Road CI Checks; illustrative examples remain separate from live synthetic-evidence results. |

A **PASSED** Road CI result means the synthetic readings met the demonstration's thresholds. It **does not** certify a completed physical repair. Current evidence was generated **independently** of the saved PRs.

## Architecture at a glance

```mermaid
flowchart LR
    VS["Condense Vehicle Simulator<br/>5 simulated trucks"] --> RAW["Kafka: fleetguard-labs_raw-events"]
    RAW --> RS["Condense: Road Signals transform"]
    RS --> PROCESSED["Kafka: fleetguard-labs_road-signals"]
    PROCESSED --> API["Node.js / Express backend"]
    SYN["Node.js synthetic surface publisher<br/>RD-012 only"] --> SENSOR["Kafka: fleetguard-labs_surface-readings"]
    SENSOR --> EVIDENCE["Condense: Surface Evidence transform"]
    EVIDENCE --> ASSESS["Kafka: fleetguard-labs_road-assessments"]
    ASSESS --> API
    API --> UI["React / Vite dashboard"]
    UI --> PR["Demo Repair PR REST API<br/>JSON persistence"]
    PR --> API
```

See [ARCHITECTURE.md](ARCHITECTURE.md) for event schemas, topics, consumer groups, persistence and data limitations.

## Repository structure

```text
frontend/                  React + TypeScript + Vite dashboard
backend/src/               Express APIs, Kafka consumers, storage, SSE
backend/scripts/           Synthetic surface-reading publisher
backend/test/              Backend tests
condense/road-signals/     Source backup of deployed vehicle transform
condense/surface-evidence/ Source backup of deployed synthetic evidence transform
AI_USAGE.md                AI assistance / prebuild disclosure
HACKATHON_PLAN.md          Historical build log and submission checklist
```

The processor sources in `condense/` are **backups of independently published Condense applications**. Editing them locally does **not** automatically redeploy the running applications.

## Local setup

**Requirements:** Node.js **22+**, npm, organizer-authorized access to the FleetGuard Labs Kafka resources, and working Condense deployments. The Kafka broker and sandbox are organizer-managed and may not remain accessible after the event.

1. Install backend dependencies and create a private environment file:

   ```powershell
   cd backend
   npm install
   Copy-Item .env.example .env
   ```

2. Edit `backend/.env` **only on your own machine**, using values from the authorized Kafka dashboard:

   ```dotenv
   PORT=4000
   CORS_ORIGIN=http://localhost:5173
   KAFKA_BROKERS=<broker-host:port>
   KAFKA_USERNAME=<authorized-username>
   KAFKA_PASSWORD=<authorized-password>
   ```

   Never commit or share real credentials. The Kafka sandbox currently uses **SASL_PLAINTEXT + SCRAM-SHA-512**, as configured by the organizer; this connection is not TLS-encrypted and should not be presented as an Internet-secure production deployment.

3. Start the backend from `backend/`:

   ```powershell
   npm run dev
   ```

4. In a **second terminal**, start the frontend:

   ```powershell
   cd frontend
   npm install
   npm run dev
   ```

Open the localhost URL printed by Vite (usually `http://localhost:5173`; it may choose `5174` when 5173 is occupied). Vite proxies `/api` and `/health` to backend port 4000. **Do not start a second backend instance if port 4000 is already occupied.**

## Kafka topics and Condense apps

| Kafka topic | Producer | Consumer |
| --- | --- | --- |
| `fleetguard-labs_raw-events` | Condense vehicle simulator | Condense Road Signals |
| `fleetguard-labs_road-signals` | Condense Road Signals | Node.js vehicle consumer |
| `fleetguard-labs_surface-readings` | Synthetic publisher script | Condense Surface Evidence |
| `fleetguard-labs_road-assessments` | Condense Surface Evidence | Node.js assessment consumer |

The team prefix is `fleetguard-labs_`. Deployed connectors are the vehicle simulator, Road Signals processor and Surface Evidence processor. The measured road-evidence path uses a separately authored *synthetic* source, **not** the vehicle GPS feed.

### Reproduce the RD-012 synthetic evidence demo

After deploying the **Surface Evidence** processor and confirming it is listening, from `backend/` run:

```powershell
npm run sensor:before
npm run sensor:after
```

The publisher sends **12 readings per phase**, from **three simulated IDs**. The current source uses fixed sample IDs/timestamps and the Condense processor retains phase state **in memory**. These commands are intended for a fresh demo run, not an indefinitely repeatable multi-run workflow: resending fixed IDs while the same processor state is populated will **not** produce a new PR-specific CI run.

The Condense transform requires 12 unique readings per phase with 4 per simulated vehicle. Its example thresholds are **0.25 g** before, **0.12 g** after and a minimum **60% reduction** for passing. The recorded demonstration produced **80.36% reduction** and `passed`. Measurements, thresholds and decision are for the synthetic demonstration only.

## Backend API

| Route | Purpose |
| --- | --- |
| `GET /health` | Vehicle Kafka consumer health; does **not** represent both consumers |
| `GET /api/vehicles` | Latest per-truck normalized observations |
| `GET /api/observations?limit=50` | Recent observation history (in-memory, bounded) |
| `GET /api/summary` | Session vehicle totals and vehicle consumer status |
| `GET /api/events` | Server-Sent Events; named `observation` events |
| `GET /api/road-evidence` | All locally captured Condense assessment snapshots and assessment Kafka status |
| `GET /api/road-evidence/RD-012` | RD-012 before/after/verification; missing data is explicitly represented |
| `GET /api/repair-prs` | List saved demo repair PRs |
| `GET /api/repair-prs/:id` | Get one saved demo PR |
| `POST /api/repair-prs` | Create demo proposal with title, roadId, description, agency, start, end |
| `POST /api/repair-prs/:id/approve` | Proposed → Approved |
| `POST /api/repair-prs/:id/complete` | Approved → Completed |

The Repair PR API is **local hackathon demo software, without production authentication or authorization**. Do not expose it as a public write-enabled service.

Backend writes `backend/data/road-evidence.json` and `backend/data/repair-prs.json`; both are Git-ignored local files. The road assessment consumer persists accepted events for restart recovery; Kafka retention was configured at about **30 minutes** in the hackathon sandbox, so missed events may be unrecoverable.

## Test and verification

```powershell
cd backend
npm test

cd ../frontend
npm run lint
npm run build
```

Manual journey: confirm five simulated trucks update, select RD-012, inspect **Condense Road Evidence**, create a **demo** Repair PR, approve and complete it, refresh to confirm persistence, then navigate to **independent** Condense Road CI results. Preserve the separation from illustrative map statuses and archived sample runs.

## Known limitations & next steps

- Real-world road sensing, accurate geospatial road matching and physical repair verification are **not implemented**.
- Only RD-012 has a Condense-processed synthetic surface dataset; other three map segments use illustrations.
- CI outcomes are not automatically triggered by completing a demo Repair PR, nor tied to a unique PR/run ID.
- Synthetic source data and Condense state are fixed/in-memory; robust multi-run CI and durable stream processor state are future work.
- Vehicle observation history is in-memory; repair/evidence snapshots are locally persisted but not shared or production-durable.
- Broker credentials appeared in a development screenshot and **must be rotated by an authorized administrator**; update all running connectors and local clients together. Never publish the credential in this repository, video or submission.
- Environment is organizer-provided, temporary and subject to sandbox availability.

## Disclosure and license

The original frontend UI was prepared before the build window, as permitted under the event rules; the project-specific backend, Condense processors and live integrations were built during the hackathon. **OpenAI ChatGPT and Codex were used extensively for planning and code implementation**, under participant direction and with manual validation. Details: [AI_USAGE.md](AI_USAGE.md).

The repository is licensed under the [MIT License](LICENSE). Bundled Barlow font files have their own **SIL Open Font License** in [frontend/public/fonts/OFL.txt](frontend/public/fonts/OFL.txt). Additional asset provenance should be reviewed before public release.

**Submission:** Follow the organizer's official form announced for **Sunday, November 29 after 5 PM IST**; verify the latest official rules, public repository access, demo video length and all final links before submitting by the announced deadline.
