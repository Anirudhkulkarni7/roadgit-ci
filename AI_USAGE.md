# ROAD.GIT CI — AI Assistance, Provenance and Reuse Disclosure

**Configure 2026 · FleetGuard Labs (CFG-254W)**

This was participant-directed development with extensive AI assistance, not entirely manually authored software.

## 1. Build timing

- Before the official build window opened (November 28, 2026, 00:00 IST): an illustrative React/Vite/TypeScript frontend was prepared, including road fixtures, map art, sample repair PRs and sample CI runs. This prebuilt frontend is disclosed under the organizer's rules.
- During November 28–29: the participant created the four authorized Kafka topics and deployed the simulator and two processors; the project-specific Node backend, live integration, synthetic evidence publisher, persisted repair workflow, correlated verification and reliability fixes were implemented. The frontend was further modernized during the window.

## 2. AI tools and actual contributions

| Tool | Contributions |
| --- | --- |
| OpenAI ChatGPT | Concept and scope, architecture, Condense/Kafka guidance, debugging, processor code, Codex prompts, source review and documentation. Through the GitHub integration, ChatGPT directly committed substantial PR-linked verification code and tests (Condense run correlation, synthetic publisher, backend persistence/API, frontend verification integration), then completed missing CI pipeline and result-dialog styling on the UI branch. |
| OpenAI Codex in VS Code | Generated and modified substantial React, Node/Express and test code including original integration and persisted PRs, SSE silent-stream recovery, REST fallback, four telemetry regression tests, responsive command-center redesign and partial animated result dialog refinement. Codex also reported fixture-based browser/layout tests and read-only live integration checks. |

The participant provided direction, managed branches and local builds, reviewed generated outputs, performed manual live tests and supplied terminal results. Git history retains the actual sequence of contributions. No claim of independent manual authorship or third-party audit is made.

## 3. Human deployment and validation

- Registered the team, obtained assigned workspace access, created the team Kafka topics and configured/deployed the three connectors manually. Condense mentor Abhishek provided operational help with an initial simulator authentication issue.
- Inspected actual Kafka input/output and Condense logs; manually deployed the updated Surface Evidence v1.1.0 on the existing connector with one replica.
- Verified five live simulated vehicles, independent RD-012 evidence, saved repair PR lifecycle and three correlated live verdicts (passed, failed, insufficient evidence), with distinct run IDs, evidence isolation and backend restart persistence.
- Reproduced frontend SSE recovery bug, then validated automatic recovery, REST fallback with SSE blocked and return to Live when unblocked.
- Reviewed mobile and desktop screens, tested the new map and verified a newly completed passing PR opened the result dialog. The revised UI's complete write-path testing is not claimed to be exhaustive.
- Participant's terminal output at source commit 0dc727c reported 24 backend + 5 Condense + 4 frontend automated tests passing, plus lint and production build. Processor/transport tests use mocks; live checks are separate. Codex's desktop layout and write-workflow checks used browser/fixture data. No independent third-party validation is claimed.

## 4. Data and asset provenance

- Five GPS/speed telemetry streams: organizer Condense Fleet Tracking And Management simulator. No physical vibration sensing or actual pothole detection.
- Separate synthetic surface publisher in backend/scripts/publishSurfaceReadings.js: fixed legacy dataset and deterministic PR-correlated scenarios. Both phases are simulated when a supported PR completes. The three synthetic sensor vehicle IDs are not the GPS fleet.
- Condense performs genuine calculations on these synthetic events. Recorded improved case: 0.335 g RMS before, 0.0658 g after, 80.36% reduction; unimproved and low-baseline cases yield failed and insufficient evidence. No physical repair is verified.
- Four road segments, SVG road-map artwork, UI graphics, illustrative PRs and sample CI runs are demo fixtures, not municipal GIS data. AI-assisted UI implementation and artwork refinements are disclosed here. External reference screenshots inspired visual design; no claim of independently auditing all asset provenance is made.
- Organizer-provided Condense platform, simulator and temporary Kafka sandbox are external infrastructure; they are not redistributed as this project's code.

## 5. Dependencies and license

See frontend/package.json, backend/package.json and their lockfiles for versions. Libraries include React, Vite, TypeScript, GSAP, Tailwind, Lucide, Express, KafkaJS, dotenv, cors and Nodemon. The root [MIT license](LICENSE) applies to project code; third-party components retain their own licenses. The bundled Barlow font retains its [SIL Open Font License](frontend/public/fonts/OFL.txt). Final third-party asset and package metadata review remains required.

## Video, pitch and submission assets

- OpenAI ChatGPT assisted with the pitch concept, scripts, architecture diagram and five presentation slide images, as well as recording, editing and submission guidance.
- Windows Snipping Tool was used by the participant to capture actual application and running Condense footage. Microsoft Clipchamp (browser) was used to assemble the video, generate AI narration (English US, Andrew Multilingual, neutral, low pitch, 1x pace), add transitions and generate automatic captions. The participant manually reviewed and corrected the video.
- No celebrity voice imitation, stock soundtrack or extra sound effects were selected for the final edit.
- The conflict illustration is a labeled sample; the saved repair workflow and verification outputs are actual demo execution on synthetic data. The completion click was missed in the final recording; the footage shows the ensuing verification and recorded outcomes rather than a fabricated click.
- The participant exported at 1080p, reviewed playback and verified the unlisted YouTube video in an incognito window. Demo (4:43): https://youtu.be/5fvtwYUPp9w .
- The AI-assisted architecture diagram and actual Condense canvas screenshot were packaged together and the participant verified download access. No physical road measurements or third-party endorsement are claimed.

## 6. Submission and security

Keep credentials and runtime snapshots out of Git, screenshots and video. Targeted tracked-file/history checks and a local exact-current-password scan passed. The participant also ran Gitleaks 8.30.1 with all local Git refs on November 29: 63 commits scanned, approximately 641.88 KB, no leaks detected. These checks are not comprehensive security clearance. Any exposed secrets require authorized remediation under the rules. The local write API is unauthenticated and must not be publicly exposed as a production service.

The README, video and form must describe genuine Condense processing of synthetic evidence, the separate independent and linked verification semantics, prebuilt frontend, reused assets and AI assistance accurately.
