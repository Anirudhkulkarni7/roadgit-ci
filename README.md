# ROAD.GIT CI

**Cars detect it. Engineers fix it. Cars verify it.**

**Configure 2026 — Zeliot × Condense** · **FleetGuard Labs (CFG-254W)** · Connected Vehicle Insights

Road maintenance teams need a coordinated way to propose repairs, avoid overlapping work windows and assess whether conditions improve. ROAD.GIT CI brings Git-inspired review and continuous verification to that workflow. This is a working **hackathon MVP**, not a production municipal service.

> **Evidence boundary:** Five simulated trucks supply GPS and speed only. The separate synthetic vibration publisher supplies evidence for RD-012 Market Road only. The map, road statuses and illustrative sample runs are fixtures, not live GIS diagnoses. Both before and after synthetic samples are generated when a demo repair is completed. No physical pothole or repair is verified.

## What works

| Capability | Actual implementation |
| --- | --- |
| Live Road Health | Five simulated vehicles, Kafka connection status, live SSE, REST snapshot fallback, illustrative road map and road detail drawer. |
| Repair Pull Requests | Persisted proposals, date validation, same-road overlapping active work-window rejection, approval, completion and activity history. |
| Road CI | Completion of an eligible RD-012 PR creates a unique run and publishes 24 correlated synthetic readings. Condense computes before/after assessments and the verdict. |
| Evidence | Run-specific results and provenance, independent road evidence, explicit retry of the same run, and durable local repair/evidence snapshots. |
| Command center | Responsive React workspace, compact desktop panels, connected evidence stages and a result dialog for newly observed completed runs. |

Git terminology is a workflow metaphor; the app does not create real GitHub pull requests.

## Demo and submission artifacts

- [Pitch and technical demonstration (4:43, unlisted YouTube)](https://youtu.be/5fvtwYUPp9w)
- [FleetGuard Labs.zip — architecture diagram and actual Condense pipeline image](https://drive.google.com/file/d/1LB0KnTp0wjYJqzH2xyuPdUO30LktnBky/view?usp=sharing)

The participant verified both links in an incognito browser and downloaded the ZIP. The demo uses AI narration and captions; see [AI_USAGE.md](AI_USAGE.md).

## Architecture

```mermaid
flowchart LR
  SIM["Condense Vehicle Simulator"] --> RAW["Kafka: raw-events"]
  RAW --> RS["Condense Road Signals"]
  RS --> SIGNALS["Kafka: road-signals"]
  SIGNALS --> API["Node.js REST / SSE"]
  UI["React command center"] <-->|HTTP / SSE| API
  API --> PR["Repair PR store"]
  PR --> PUB["RD-012 completion: unique run + 24 synthetic readings"]
  PUB --> SURFACE["Kafka: surface-readings"]
  SURFACE --> CI["Condense Surface Evidence v1.1.0"]
  CI --> OUT["Kafka: road-assessments"]
  OUT --> API
  API --> STORE["Local evidence snapshot"]
```

All four topics use the assigned `fleetguard-labs_` prefix. Condense performs actual streaming validation, aggregation and threshold-based verification. Node.js provides app-facing state, the synthetic publisher and HTTP/SSE delivery. See [ARCHITECTURE.md](ARCHITECTURE.md).

## Local setup

Use **Node.js 22.13+ (22.x) or Node.js 24+** and npm, with authorized access to the organizer's temporary Kafka environment and running Condense connectors.

From the repository root in PowerShell:

```powershell
cd backend
npm ci
Copy-Item .env.example .env
```

Only create the environment file if it does not already exist. Fill in the authorized values locally; never commit or share them.

```dotenv
PORT=4000
CORS_ORIGIN=http://localhost:5173
KAFKA_BROKERS=<authorized-broker-host:port>
KAFKA_USERNAME=<authorized-username>
KAFKA_PASSWORD=<authorized-password>
```

The organizer's sandbox uses SASL_PLAINTEXT with SCRAM-SHA-512; this is not an encrypted production connection.

Start the backend:

```powershell
npm run dev
```

In a second terminal, from the repository root:

```powershell
cd frontend
npm ci
npm run dev
```

Open the URL Vite prints (normally port 5173, or 5174 if occupied). The development proxy forwards /api and /health to port 4000. Do not run multiple backend instances with the same Kafka consumer groups. For a local backend without Nodemon, use npm start. The frontend build is static; a hosted deployment would require an appropriate reverse proxy and security controls.

## Condense and Kafka setup

| Topic | Producer | Consumer |
| --- | --- | --- |
| `fleetguard-labs_raw-events` | FleetGuard Vehicle Simulator | FleetGuard Road Processor |
| `fleetguard-labs_road-signals` | FleetGuard Road Processor | Node vehicle consumer |
| `fleetguard-labs_surface-readings` | Node synthetic publisher | FleetGuard Surface Processor |
| `fleetguard-labs_road-assessments` | FleetGuard Surface Processor | Node assessment consumer |

The three connectors were deployed in the assigned FleetGuard Labs workspace. The surface processor was updated to **v1.1.0**, one replica, preserving the existing connector and topics. Source backups, Dockerfiles and dependency manifests are in `condense/road-signals/` and `condense/surface-evidence/`. The simulator is organizer-provided.

To reproduce deployment with organizer authorization, use the assigned workspace and topics, configure the simulator's Fleet Tracking And Management source to the raw topic, and publish the two JavaScript apps using their checked-in source and Dockerfiles. Configure the authorized Kafka credentials in private connector settings, use plain Docker image names (not registry URLs), deploy one replica per processor and verify logs and output messages. Local source changes do not automatically update Condense. Do not duplicate the existing deployments or use another team's resources.

**Jury access:** Open https://app.condense.io/pipelines using the organizer-authorized judge account and select the FleetGuard Labs workspace (CFG-254W). Organizer mentor Abhishek confirmed that judges already have access. The three running connectors are also shown in the demo video. No passwords are included; sandbox availability and permissions are organizer-controlled.

## Reproduce the demo

1. Confirm five simulated vehicles update in Live Road Health and both Kafka consumers are connected.
2. In Repair Pull Requests, create an RD-012 proposal with an unused date window, then approve it.
3. Select a synthetic scenario and mark demo work completed. This persists a unique run before publishing 12 before and 12 after samples from three simulated sensor IDs (four samples per vehicle per phase).
4. Observe the recorded before/after stages and the PR-linked verdict. Open provenance to inspect IDs, timestamps and Kafka source offsets.
5. Repeat with a new PR for each alternative scenario. Historical PRs and the independent road result must not acquire another PR's verdict.

| Scenario | Before g RMS | After g RMS | Reduction | Expected verdict |
| --- | ---: | ---: | ---: | --- |
| Improved surface | 0.335 | 0.0658 | 80.36% | Passed |
| Unimproved surface | 0.335 | 0.335 | 0% | Failed |
| Low baseline | 0.0658 | 0.0658 | 0% | Insufficient evidence |

Passing requires an elevated baseline >= 0.25 g RMS, after mean <= 0.12 g RMS and reduction >= 60%. These are synthetic demo thresholds, not engineering standards.

An older independent demo can be generated from backend/ with npm run sensor:before and npm run sensor:after, using the fixed legacy IDs. A populated processor can deduplicate those IDs; the legacy CLI is not the repeatable PR workflow. Retained independent evidence is displayed separately. Fresh local setups do not automatically contain our historical PRs or evidence snapshots.

## API and storage

| Endpoint | Purpose |
| --- | --- |
| GET /health | Vehicle consumer status only |
| GET /api/summary, /api/vehicles, /api/observations | Vehicle telemetry |
| GET /api/events | SSE observation stream |
| GET /api/road-evidence, /api/road-evidence/:roadId | Independent road evidence and assessment connectivity |
| GET /api/repair-prs, /api/repair-prs/:id | Saved proposals |
| POST /api/repair-prs | Create proposal: roadId, title, description, agency, start, end |
| POST /api/repair-prs/:id/approve | Approve |
| POST /api/repair-prs/:id/complete | Complete; optional profile improved, unimproved or low_baseline |
| GET /api/repair-prs/:id/verification | Run, status, correlated evidence and Kafka status |
| POST /api/repair-prs/:id/verification/retry | Retry eligible run with identical sample IDs |

Local JSON snapshots in backend/data/ are ignored by Git. They survive backend restart, but are not a shared database. Vehicle state is in memory. The frontend watches for silent SSE delivery after 15 seconds and uses REST snapshots while reconnecting, retaining a 60-second stale-data warning.

## Tests

From the repository root:

```powershell
cd backend
npm test
cd ..
node --test condense/surface-evidence/index.test.js
cd frontend
node --test
npm run lint
npm run build
```

Participant-reported final run at source commit `0dc727c`: **24 backend + 5 Condense + 4 frontend tests passed**, lint and build passed. Automated tests use mocks/isolated fixtures; separate live checks verified the three PR outcomes, result isolation, backend persistence, SSE recovery, blocked-stream REST fallback, SSE restoration and a newly triggered passing result dialog. A separate fresh clone also passed dependency installation, all 33 tests, lint and build. Organizer-confirmed jury access and participant-observed running connector logs were checked separately.

## Limitations, challenges and next steps

- Only RD-012 supports linked synthetic CI. There are no physical sensors, GPS-to-road matching or real repair certification.
- The simulator and surface pipeline are separate. An unknown surface is correctly displayed as Not assessed.
- Condense keeps run state in memory (bounded to 100 active runs, one-hour idle expiry); restart recovery and exactly-once delivery are not guaranteed. Retry resends the same batch, not a new verdict override.
- Kafka retention is short (approximately 30 minutes); organizer infrastructure is temporary. Stored evidence may not be available on a new machine.
- The local demo repair API is unauthenticated; do not expose it as a public write-enabled service.
- Participant dependency scans reported zero frontend and backend production vulnerabilities; two moderate development-only Nodemon/minimatch warnings remain. Gitleaks 8.30.1 reported no leaks across 63 commits before final documentation updates. Targeted checks are not exhaustive security clearance.
- Production next steps: real calibrated vibration data, geospatial matching, durable stream state, authenticated municipal workflows and field validation.

## License and disclosure

Root [MIT license](LICENSE); bundled Barlow font [SIL Open Font License](frontend/public/fonts/OFL.txt). See [AI_USAGE.md](AI_USAGE.md) for prebuilt frontend, AI and asset provenance, including direct ChatGPT-assisted GitHub changes and Codex work.

Official submission form: https://forms.cloud.microsoft/r/Xbb9v4Z7eW . Deadline November 29, 2026, 23:59 IST. See [HACKATHON_PLAN.md](HACKATHON_PLAN.md) for the current checklist.
