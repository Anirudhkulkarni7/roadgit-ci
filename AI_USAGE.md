# ROAD.GIT CI — AI Assistance, Provenance and Reuse Disclosure

**Configure 2026 · FleetGuard Labs (CFG-254W)**

ROAD.GIT CI was developed by Aniruddh Kulkarni as a solo participant, using an AI-assisted engineering workflow. The participant owned the project, directed its design and implementation, managed its development environment and deployment, evaluated generated code, and validated the working system. This document records the contributions of the AI tools, reused materials and the participant's hands-on work.

## 1. Development timeline

- Before the official build window (November 28, 2026, 00:00 IST): an illustrative React/Vite/TypeScript frontend was prepared with road fixtures, map artwork, sample repair PRs and sample CI runs. This frontend reuse is disclosed in accordance with the hackathon rules.
- During November 28–29: the participant directed the implementation of the project-specific Node.js backend, live telemetry integration, custom Condense processors, synthetic evidence publisher, persisted repair workflow, correlated verification and reliability improvements. The frontend was further refined during the build window.
- The participant configured the assigned Condense workspace, created four authorized Kafka topics and deployed all three connectors during the event.

## 2. Participant responsibilities and engineering contributions

As the solo developer and team lead, Aniruddh was responsible for the following:

- **Product direction:** evaluating mobility use cases, selecting the Git-inspired road maintenance concept, defining the prototype scope and prioritizing features for the hackathon.
- **Engineering execution:** directing the AI-assisted frontend and backend implementation, working with the local development environment, reviewing generated outputs, managing Git branches and integrating changes into the final application.
- **Streaming infrastructure:** configuring the Kafka topics, simulator and custom Condense connectors; managing deployment versions; inspecting input/output events and processor logs; and troubleshooting connectivity with mentor guidance.
- **Application integration:** running the frontend and backend locally, exercising repair proposals, schedule validation, approvals and completion, and validating the end-to-end event flow from the backend through Kafka and Condense to the UI.
- **Reliability and quality:** reproducing streaming issues, testing recovery and polling fallback, validating verification outcomes and restart persistence, reviewing responsive layouts, running automated tests, lint, builds, dependency audits and secret scans.
- **Presentation and delivery:** reviewing the architecture and product visuals, recording the working application and Condense pipeline, assembling and reviewing the demonstration video, preparing submission materials and submitting the project.

The participant used AI tools throughout development to accelerate implementation, problem-solving and documentation, while retaining responsibility for the project and its validation. Git history preserves the implementation sequence and contributions.

## 3. AI tools and contributions

| Tool | How it was used |
| --- | --- |
| OpenAI ChatGPT | Ideation, architecture and implementation guidance, Condense/Kafka troubleshooting, code and test generation, debugging, Codex prompts, source review and documentation. The GitHub integration also made direct contributions to PR-linked verification, run correlation, synthetic publishing, backend persistence and APIs, frontend integration, tests and CI/result-dialog styling. |
| OpenAI Codex in VS Code | Assisted implementation and modification of React and Node/Express code, including the original integration, persistent repair PRs, SSE recovery, REST fallback, four telemetry regression tests, responsive command-center UI and result-dialog refinements. Also assisted fixture-based browser/layout checks and read-only integration checks. |
| Microsoft Clipchamp AI | Text-to-speech narration and automatic captions for the final demonstration video. |

AI-generated implementation was substantial; the project is not presented as entirely manually authored software. No external pretrained ML model or generative AI service is needed at application runtime. Verification decisions are calculated deterministically by the custom Condense processor.

## 4. Deployment and validation

- The participant registered the team, obtained workspace access, created Kafka topics and manually configured and deployed the three Condense connectors. Condense mentor Abhishek provided operational guidance on an initial simulator authentication issue.
- Actual Kafka input/output and Condense logs were inspected, and the updated Surface Evidence v1.1.0 processor was manually deployed on the existing connector with one replica.
- Live validation covered five simulated vehicles, independent RD-012 evidence, the saved repair PR lifecycle and three PR-correlated verdicts (Passed, Failed and Insufficient Evidence), with distinct run IDs, evidence isolation and backend restart persistence.
- The participant reproduced an SSE recovery issue and validated automatic reconnection, REST fallback when SSE was blocked and restoration of the live connection.
- The participant reviewed mobile and desktop layouts, the revised map and a newly completed PR's passing result dialog. Full write-path coverage of the revised UI was not exhaustive.
- The participant's test results at source commit `0dc727c` showed 24 backend, 5 Condense and 4 frontend tests passing, together with lint and production build. A separate clean-clone install and validation also passed. Automated processor/transport tests use mocks and fixtures; live integration checks were performed separately. No independent third-party audit is claimed.

## 5. Data and asset provenance

- **Vehicle telemetry:** organizer-provided Condense Fleet Tracking And Management simulator, generating GPS and speed observations for five simulated vehicles.
- **Surface evidence:** project-generated synthetic readings in `backend/scripts/publishSurfaceReadings.js`, including deterministic PR-correlated scenarios and a legacy synthetic dataset. Both measurement phases are generated at completion of a supported repair PR. The three synthetic sensor IDs are separate from the GPS fleet.
- **Verification:** Condense genuinely processes these measurements. The demonstrated improved case moved from 0.335 g RMS to 0.0658 g RMS (80.36% reduction); the unimproved and low-baseline scenarios produce Failed and Insufficient Evidence respectively.
- **UI assets:** four illustrative road segments, SVG map artwork, interface graphics, sample PRs and sample CI runs are demo fixtures, not municipal GIS records. AI-assisted artwork and external UI reference screenshots were used for design inspiration.
- **Infrastructure:** the organizer's Condense platform, simulator and temporary Kafka sandbox are used under authorized hackathon access and are not redistributed as project code.

The prototype does not perform physical pothole detection or certify real road repairs.

## 6. Dependencies and licenses

The root [MIT license](LICENSE) applies to project code. Third-party libraries, fonts and tools retain their respective licenses and service terms.

| Component | License |
| --- | --- |
| React, React DOM, React Router, Vite, Tailwind CSS | MIT |
| Express, KafkaJS, CORS, Nodemon | MIT |
| TypeScript, Apache Kafka | Apache-2.0 |
| Lucide React | ISC |
| dotenv | BSD-2-Clause |
| GSAP, @gsap/react | [GSAP Standard License](https://gsap.com/standard-license) |
| Barlow font | [SIL Open Font License 1.1](frontend/public/fonts/OFL.txt) |
| ESLint and associated development tooling | Respective package licenses |

Exact dependency versions and license metadata are recorded in the frontend and backend package manifests and lockfiles. The organizer-provided simulator is used under hackathon access terms. ChatGPT, Codex and Clipchamp are used subject to their applicable service terms. Direct dependency license metadata was reviewed; a comprehensive third-party asset and licensing audit has not been performed.

## 7. Pitch, demo and submission materials

- ChatGPT assisted with the pitch script, architecture diagram and presentation visuals.
- The participant captured actual application and Condense pipeline footage using Windows Snipping Tool, edited the video using Microsoft Clipchamp, generated narration and captions, and manually reviewed the final presentation.
- The conflict illustration is labeled as a sample. The recorded repair workflow and verification results reflect actual demo execution using synthetic measurements; the verification footage shows processing and results following repair completion.
- The participant exported the 1080p demonstration (4:43), reviewed playback and verified public-link accessibility: https://youtu.be/5fvtwYUPp9w.
- The participant packaged the architecture diagram and actual Condense pipeline screenshot and verified download accessibility.

## 8. Security and submission integrity

Private configuration and runtime snapshots are excluded from Git. Targeted sensitive-file and credential checks were performed. At the submitted commit `88e4d694bb3b6f49cbfd54c0372b34593f847f03`, the participant's Gitleaks 8.30.1 scan covered 66 commits across local refs with no detected leaks. Frontend and backend production dependency audits reported zero vulnerabilities; two moderate backend development-dependency findings were retained rather than applying a breaking forced update.

These checks do not constitute complete security clearance. Previously exposed credentials require authorized remediation under the organizer's rules. The local write API is unauthenticated and is not intended for public production deployment.

This documentation-only clarification preserves the actual development history, AI contributions, reused materials and prototype limitations. It does not change the submitted application, processing logic or demonstration.
