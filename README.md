# ROAD.GIT CI

**Cars detect it. Engineers fix it. Cars verify it.**

Configure 2026 | **FleetGuard Labs** | Team **CFG-254W** | Connected Vehicle Insights

ROAD.GIT CI is a hackathon prototype for road-condition monitoring, repair pull requests, and post-repair evidence checks using simulated connected-vehicle events.

## Current status (November 27, 2026)

**Frontend-only prototype completed.** Three React/TypeScript screens are implemented with **static, illustrative** data:
- **Live Road Health** — four fictional Bengaluru-style road segments on an illustrative SVG map, road details and directory.
- **Repair Pull Requests** — sample repair records, status filtering, conflict example and non-persistent draft preview. Selecting a road can open a related sample repair.
- **Road CI Checks** — sample passed/failed/insufficient cases and before/after profile illustrations. These are **not actual computed outcomes**.

No project-specific Node.js backend, Kafka ingestion, deployed Condense stream transform, or live end-to-end processing has been implemented yet. The frontend was prepared before the official November 28–29 build window, as permitted by the rules with disclosure.

## Run the frontend

Requirements: Node.js and npm.

```bash
cd frontend
npm install
npm run dev
```

The dev server prints the local URL. To validate:

```bash
npm run lint
npm run build
```

## Planned real-time flow (not implemented yet)

```text
Synthetic vehicle telemetry
  -> Team-prefix Kafka raw-events topic
  -> Condense streaming connectors / custom transform
  -> Team-prefix Kafka processed-events topic
  -> Node.js application backend
  -> React UI
```

Simulator schema, Kafka prefix, credentials and Condense starter templates **must be verified in the organizer-assigned environment**. The final solution must actually run on Condense; sample UI visuals are not evidence of a working pipeline.

## Project records

- [**HACKATHON_PLAN.md**](HACKATHON_PLAN.md): authoritative *working checklist* for our plan, completed/pending work, constraints, Condense onboarding, judging and submission.
- [**AI_USAGE.md**](AI_USAGE.md): prebuilt frontend and AI-assistance disclosure; update with actual additional tools and code provenance.

## Safety and submission

Use only synthetic or licensed data. Do not commit Kafka credentials, tokens or other sensitive information. The official final Google Form is posted in Discord **#announcements**; a publicly accessible repository, full judged commit SHA, reproducible instructions, architecture diagram, real pipeline evidence and a demo video of **no more than five minutes** are required. Deadline: **November 29, 2026, 11:59 PM IST**.

This README is a truthful prebuild snapshot. Replace it with complete backend/Condense setup, environment variable names, data generator and reproduction steps during the permitted build window.
