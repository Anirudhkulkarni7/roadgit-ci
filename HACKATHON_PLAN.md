# CURRENT STATUS — November 29, 2026 (supersedes historical entries below)

> Current execution plan. The historical notes below preserve the actual development decisions; old pending items, form references and schedule estimates are superseded by this section. README and ARCHITECTURE describe the current system.

## Completed build milestones

- [x] Assigned FleetGuard Labs workspace, four team-prefixed topics and three deployed connectors.
- [x] Simulated five-truck telemetry through Condense and Kafka to Node/React.
- [x] Independent RD-012 synthetic surface assessment (0.335 → 0.0658 g RMS, 80.36%, passed).
- [x] Persisted demo repair proposals, same-road work-window conflict validation, approval, completion and history.
- [x] Mission 5B: PR-linked verification with unique run IDs, surface processor v1.1.0 on the existing connector, one replica. Live passed, failed and insufficient-evidence scenarios verified; independent evidence preserved.
- [x] Run isolation and backend restart persistence verified.
- [x] Automatic SSE recovery and REST fallback validated live; stable checkpoint f6d0545.
- [x] Command-center UI refinement; new map, connected CI stages and passing verification dialog verified visually. Source checkpoint 0dc727c on feature/command-center-ui.
- [x] Final participant-reported automated regression run: 24 backend + 5 Condense + 4 frontend tests, all 33 passed, frontend lint/build passed, clean synchronized working tree.
- [x] Targeted tracked-file, sensitive filename history and current Kafka password scan passed. Frontend and backend production dependency audits reported zero; two moderate development-only warnings remain.

No more feature expansion or redesign. Retain honest scope: four illustrative roads; only RD-012 has synthetic surface evidence. Five GPS trucks and three synthetic surface IDs are separate. Both simulated measurement phases are generated at completion. No physical repair verification or real GitHub PR integration. Processor state is in memory; no exactly-once or guaranteed restart recovery.

## Official submission announcement (Nov 28, 23:30 IST)

Abhishek posted the following requirements in Discord; submissions opened earlier than previously expected.

- **Official Microsoft Forms:** https://forms.cloud.microsoft/r/Xbb9v4Z7eW
- **Deadline:** Sunday November 29, 2026, 23:59 IST; form-recorded response time counts.
- **Internal target:** before 20:00 IST on November 29.
- Team leader submits for the entire team, including every member's name, email and phone.
- Short project description and actual Condense usage.
- Demo video up to five minutes (unlisted YouTube is acceptable).
- Public GitHub repo with permissive open-source license and full commit SHA.
- Link to **FleetGuard Labs.zip** containing architecture diagram and actual Condense pipeline image, with Anyone with the link sharing.
- Secure instructions for how the jury accesses the Condense pipeline; no passwords in the form.
- Open all links in an incognito window; remove secrets from code.
- Resubmission before the deadline is allowed; the latest complete submission counts.
- Ask questions in general-queries and technical questions in condense-help.

Latest technical guidance: cloned data belongs in /home/condense/workspace; Docker image names must be plain names, not URLs. Existing processors were manually uploaded and published with plain image names. No additional connectors or topics are needed.

## Finalization status — November 29

- [x] Fresh clone: clean dependency installation, all 33 tests, lint and production build passed.
- [x] Unused template assets removed; root MIT and Barlow font license present.
- [x] Fast-forward merged tested implementation to main; engineering freeze at 483c70a318849cf6f9c81496a0c52b1f238a51b4.
- [x] Three running Condense connectors and actual processor logs checked; mentor confirmed judge workspace access.
- [x] Architecture diagram and actual pipeline screenshot packaged as FleetGuard Labs.zip; participant verified incognito preview and download: https://drive.google.com/file/d/1LB0KnTp0wjYJqzH2xyuPdUO30LktnBky/view?usp=sharing
- [x] Pitch and technical demo exported at 1080p, 4:43, with AI narration, captions, real screen recordings and explicit synthetic-data limitations; participant reviewed playback and verified unlisted video access: https://youtu.be/5fvtwYUPp9w
- [x] Gitleaks 8.30.1 scan of all local Git refs reported 63 commits and no detected leaks before final documentation commits.
- [x] README and AI_USAGE updated with actual video tools, demo links, access and validation details.

## Remaining tasks in order

- [ ] Synchronize final documentation; rerun secret scan over the updated refs, check dependency audit and confirm authorized remediation of any previously exposed credential. Scans alone do not establish complete security clearance.
- [ ] Final review of license/asset provenance and media disclosures; no comprehensive third-party security or licensing audit claimed.
- [ ] Make the repository public after clearance, verify incognito access and record final full commit SHA.
- [ ] Final Condense connector health and submission link checks. Judge access was confirmed by the mentor; no credentials in the form.
- [ ] Submit official Microsoft Form and save receipt/ID/timestamp. Do not change submitted behavior after deadline.
- [ ] Optional after submission: public LinkedIn/Instagram showcase, #Configure26, tag Zeliot or @condense.io as appropriate and share post link in Discord #showcase. Per organizer announcement, separate engagement prize pool is ₹75,000, counted through Dec 2, 2026 at 23:59 IST. Genuine engagement only; does not affect project judging.

## Judging focus

Official Rules V1.1 Section 12: Condense 30%, mobility relevance 25%, technical completeness 20%, innovation 15%, presentation 10%. Eligibility, completeness, pipeline execution and judge access are checked before scoring. Demonstrate real processing, useful repair lifecycle, repeatability and honest limitations; do not claim guaranteed marks.

---

# ROAD.GIT CI — Historical Build Plan and Notes

> **Living project checklist.** Update this document whenever a decision, test result or official requirement changes. This is a plan, not proof of implemented behavior.

## Project identity
- **Team:** FleetGuard Labs
- **Team ID:** CFG-254W
- **Project:** ROAD.GIT CI
- **Tagline:** Cars detect it. Engineers fix it. Cars verify it.
- **Primary domain:** Connected Vehicle Insights
- **Target user:** Road maintenance / municipal engineering teams
- **Idea:** Simulated vehicle observations provide evidence of possible road-surface defects; engineers manage repair pull requests; new observations help verify whether conditions improved.
- **Data and safety:** Synthetic/licensed events only. No access to or control of live vehicles or road infrastructure.

## Historical status snapshot — November 27, 2026

### Completed
- [x] Hackathon team registration and Discord team post.
- [x] Private Discord team thread **FleetGuard Labs** under **#team-discussions**, with Abhishek included.
- [x] GitHub repository and React/Vite/TypeScript frontend.
- [x] **Live Road Health:** illustrative SVG Bengaluru-style map, four selectable road segments, statuses, observation details, road directory/search.
- [x] **Repair Pull Requests:** static sample PRs, status filters, details, conflict example, local draft preview (not persisted).
- [x] **Road CI Checks:** static example passed/failed/insufficient results, before/after sample profiles and verification stages.
- [x] Road selection now carries context into the Repair Requests screen (commit `297a30893c588339f9ed6e419f3f997e4ab18ed9`).
- [x] User reported five manual navigation tests passed; frontend lint and build passed.
- [x] Organizer's Condense Getting Started video reviewed.

### Pending / blocked
- [x] Received Condense Console invitation, activated the account, selected Configure, and accessed the assigned workspace (November 27). Kafka dashboard login details were subsequently received in the **private FleetGuard Labs thread**. **Do not self-register or create a workspace**.
- [x] Organizer-assigned **FleetGuard Labs** workspace is now visible in Condense Sandbox/Pipelines (November 27, ~9:18 PM IST); user has opened it successfully. No connectors deployed yet. Sample pipeline check still pending Kafka credentials/authorized setup.
- [ ] Inspect actual simulator telemetry JSON and available fields. **Road vibration / acceleration availability is not confirmed.**
- [x] Successfully signed into the organizer-supplied Kafka Management Dashboard on November 27 (~10:14 PM IST); **Hackathon** cluster card is visible. **Connection to broker, team prefix, ACL, topic permissions, and actual messages have not yet been verified.** Do not record or paste secrets in GitHub or AI chats.
- [ ] Build project-specific backend and streaming pipeline **only after the official build window opens**. Keep main event detection and verification processing **inside Condense**, with a thin external Node.js application layer.
- [ ] Integrate live telemetry-driven evidence, repair workflow and verification results into React.
- [ ] Test genuine end-to-end behavior with real Kafka messages and actual Condense processing.
- [ ] Prepare final demo video, architecture diagram, README, declarations, public repository and official submission.

## Existing sample roads (static UI fixtures)
| Road ID | Road name | Current preview status |
|---|---|---|
| RD-012 | Market Road | Defect detected |
| RD-008 | Station Road | Under review |
| RD-021 | Lake Road | Healthy |
| RD-035 | Park Avenue | Healthy |

The map and road locations are **illustrative, not real municipal GIS data**. All observations and charts currently use hand-authored fixtures.

## Historical proposed architecture (superseded by the actual implementation)
```text
Vehicle Data Simulator (synthetic events)
  -> Kafka topic: raw vehicle observations
  -> Condense connectors / streaming transform
  -> Kafka topic: processed road evidence
  -> Node.js backend (Kafka consumer + API/state + repair workflows)
  -> React frontend (road health, repair PRs, road CI checks)
```
- **Backend** and **Condense transform** are separate. Node.js backend code is not simply copied into Condense.
- Custom transform code may be developed in VS Code, committed to GitHub, and imported through Condense's supported application/Git workflow. Verify the assigned editor, starter template, publish and deploy steps before implementing.
- Topic names are placeholders; use **only** the actual assigned team prefix.
- Prefer **four roads with one convincing end-to-end scenario** over adding many decorative roads.
- Detect *possible* surface irregularities rather than claiming a single vibration event proves a pothole. Handle missing sensors, unreliable GPS, speed variation, repeated observations and insufficient evidence honestly.

## November 27 evening workspace activation update (Discord organizers)
- **Sachin, 7:14 PM IST:** Participants currently have view-only access; workspace assignment will happen **automatically at 9:30 PM IST**.
- **Abhishek, 8:05 PM IST:** Confirmed that users on the Configure > Environments > Sandbox page should click **Open Sandbox**.
- **Updated pre-kickoff action:** Open the *existing* Sandbox to inspect the permitted UI, but **do not create a workspace**, deploy project connectors, or begin project-specific backend/pipeline development early.
- At/after 9:30 PM IST verify that the correct **FleetGuard Labs** workspace appears. If it does not, allow for rollout delay and ask organizers in the private team thread or #condense-help without sharing credentials.
- **Kickoff video also premieres at 9:30 PM IST.** Continue to respect midnight (November 28, 00:00 IST) as the code-build start.

## November 27, ~9:18 PM — workspace confirmed
- Screenshot shows **FleetGuard Labs** in Condense application header at `app.condense.io/pipelines`, with an empty pipeline canvas and Vapor panel. The user opened Sandbox successfully; the assigned workspace is **visible**.
- Screenshot of Discord `#team-discussions > FleetGuard Labs` still shows **no Kafka credential message**. Organizer's rollout is ongoing.
- Do not create topics/connectors or project-specific code before build window; wait for assigned team prefix and Kafka access. If still missing after kickoff starts, polite follow-up in the **existing private team thread**, without sharing secrets.

## November 27, 9 PM IST — official Discord updates
- **Abhishek at 9:01 PM:** Kafka Dashboard credentials are being rolled out in **private team threads** (not necessarily by email). For FleetGuard Labs, check **#team-discussions -> FleetGuard Labs**. No Kafka credentials received/confirmed yet as of the participant's report.
- **Kafka dashboard URL:** https://kafka-sandbox.condense.io/ . Don't self-provision a cluster; use provided credentials and assigned prefix after delivery.
- **Abhishek at 9:06 PM:** The official **submission link will be sent on Sunday, November 29**. Submission must be through the official form; watch #announcements and the kickoff video for details.
- **No premature implementation:** The build window still opens on **November 28 at 00:00 IST**. Use the kickoff premiere and permitted checks beforehand.
- **Security:** Never paste Kafka passwords, SASL credentials, OTPs or session tokens in public channels, GitHub, AI prompts or screenshots shared for support.

## November 27, ~10:16 PM — Kafka monitoring screen verified
- Organizer-provided Kafka **Hackathon** cluster is accessible in Kafka Management dashboard (user screenshot).
- **Assigned Kafka resource prefix:** `fleetguard-labs_` (literal trailing underscore), for **topics and consumer groups**. Do not use earlier placeholder dot/hyphen variants.
- Connection settings visible: **SASL_PLAINTEXT** security protocol, **SCRAM-SHA-512** SASL mechanism. Client integration must match actual settings; do not commit or disclose credentials.
- Current dashboard broker overview showed **2 brokers, 0 topics/partitions**. Broker metadata looked healthy; this is not yet proof that our producer/consumer or ACL operations work.
- **Next:** Click **Topics** to inspect existing resources read-only. Do **not** create topics, deploy connectors or write project-specific backend/pipeline before midnight.

## November 27 — official kickoff transcript reviewed (newest organizer guidance)
- **Official video:** https://youtu.be/M5ynXLo_T4s . Participant supplied the complete ~8:23 kickoff transcript; actual statements below were reviewed.
- **Build period:** November 28 **00:00 IST** to November 30 **00:00 IST**, equivalent to submission deadline **November 29, 23:59 IST** under the written rules. **Do not write project backend/Condense pipeline before midnight.**
- **Access:** Condense invite is accepted; assigned FleetGuard Labs workspace visible. Kafka dashboard credentials **now received** in the private team thread; Kafka login, team prefix and actual telemetry still **need verification**.
- **If credentials unavailable for any other team by 11:30 PM:** organizer said notify them; our team has received details and need not chase.
- **Prebuilt frontend, UI templates, libraries, SDKs, connectors, and AI assistance** are permitted where applicable, with proper disclosures. **Project backend and pipeline must be built during the window**, genuine processing must run on Condense, and GitHub/GitLab repo must be publicly accessible at submission with authentic commit history.
- **Submission form:** Organizer will share it; Sunday November 29 per follow-up Discord. The **required pitch video** should introduce the problem and solution, explain actual backend/ingestion/transformation/output and Condense deployment, show the frontend, and make a convincing case for the project's value. Follow written <=5-minute limit plus full additional rulebook artifacts.
- **NEW operational limit from kickoff:** **At most FIVE active application drafts**. After an application is published/deployed and its unused draft is no longer needed, **delete the draft** to release resources; preserve source in Git. Distinct from the **TEN deployed connectors** limit in the rulebook.
- **Support:** Use the private thread or official hackathon help channels and tag mentors; avoid pasting secrets.
- **Credentials handling:** Sensitive Kafka details must only remain in authorized private storage; because credentials were pasted into an AI chat, request a replacement/rotation privately from the organizer and keep the new secret out of chat, screenshots and Git history.

### Updated pre-midnight checkpoint
1. Eat/rest; do not rush work before the official window.
2. Read/confirm kickoff guidance, ensure local frontend repository is synced and clean; no backend or pipeline implementation yet.
3. Access organizer-supplied Kafka dashboard using locally held credentials; confirm the team prefix **without disclosing passwords**. The account's authorization may need a credential rotation.
4. Inspect (read-only) any available sample telemetry/schema and starter connector instructions.
5. At **00:00 IST**, start with **one** reproducible synthetic event reaching the team-prefixed Kafka topic and then being processed through a deployed Condense transform. Prove actual offsets/output/logs before expanding features.

## Official kickoff video — November 27, 2026
- **New organizer announcement:** The **kickoff video premieres at 9:30 PM IST** on YouTube: https://youtu.be/M5ynXLo_T4s .
- **Official build window starts at midnight:** **Saturday, November 28 at 00:00 IST**, not at the kickoff premiere.
- Organizers explicitly say the video contains **submission details and technical coverage**; these must be reviewed before locking the implementation and submission plan.
- **Video review status:** Not yet reviewed. Do **not** assume additional submission instructions until the premiere video is accessible and its actual content is inspected.
- **Kickoff viewing checklist:** capture exact submission form/link instructions; repository, pipeline and video requirements; last-minute judging/rules/deadline changes; environment activation and topic-prefix details; available simulator/connector templates; deployment limits; support/help procedures.
- **Next action after premiere:** Update this plan and implementation decisions based on confirmed statements from the video; verify discrepancies with pinned official Discord announcements.

## November 27 organizer clarifications (newer instructions take precedence)
- Team posts that already have private threads may be closed by moderators. Use the **FleetGuard Labs** private thread in **#team-discussions** for team communication; closure is normal.
- Invitations are being sent in batches. Once received, **accept and activate the Condense account**, but **do not create a workspace**. Workspaces are enabled separately later. Expect no workspace immediately after signup.
- Organizer confirmed a separate read-only service **can consume** an assigned Kafka topic using the management credentials. Explicitly mention external consumption in the final demo.
- Organizer clarified that deployed custom apps generally run as **long-lived Kubernetes container processes**, so in-memory window state is possible while the process lives. Restart/redeploy can reset state, so in-memory state is not durable persistence.
- **Every deployed custom input, transform or output app counts toward the maximum 10-connector limit.** Budget all deployed connectors, including simulators/prebuilt connectors, and verify the platform's actual count.
- Organizer emphasizes that **most backend processing should run in Condense**. Place real-time validation, detection and before/after verification in Condense; restrict external Node.js to thin app-facing APIs, delivery of processed results and limited workflow state.
- **Kickoff:** Friday November 27 **9:30 PM IST** reported on the Configure 2026 Unstop event listing; check live Discord for the official joining link and any schedule changes. **Build:** November 28 00:00 IST to November 29 23:59 IST.

## Execution schedule (48 hours, planned; shift if workspace access is delayed)

| IST window | Mission | Proof of completion |
|---|---|---|
| **Nov 27, before 21:30** | Activate invite, check organization; inspect samples if authorized; kickoff preparations | Signed-in account, verified access status, no premature project backend/pipeline code |
| **Nov 27, 21:30–23:59** | Attend kickoff, record confirmed rules/link details, choose telemetry-compatible MVP | Known actual message schema and team prefix, or written blocker |
| **Nov 28, 00:00–03:00** | Build only the authorized raw event simulator -> Kafka connection | New records and advancing offsets in team raw topic |
| **Nov 28, 03:00–08:00** | Build Condense custom transform: parse/schema validation, keyed evidence, publish processed output | Actual transform logs + processed Kafka messages |
| **Nov 28, 08:00–12:00** | Rest break, verify recovery/restart behavior, stabilize running pipeline | Repeatable end-to-end Kafka -> Condense -> Kafka test |
| **Nov 28, 12:00–18:00** | Thin Node.js consumer/API + React road health integration | React updates from real processed data |
| **Nov 28, 18:00–Nov 29, 00:00** | Repair PR event/state workflow and road-specific navigation; simplify if blocked | One credible repair flow for selected road |
| **Nov 29, 00:00–07:00** | Condense-side before/after verification, insufficient-evidence handling, CI UI integration | Demonstrated road verification output from actual event processing |
| **Nov 29, 07:00–12:00** | Rest, retest, handle failures/reconnections, document known limitations | Full repeatable demo scenario and green lint/build |
| **Nov 29, 12:00–17:00** | README, architecture diagram, AI/reuse disclosure, licensing, secret audit | Public-ready repo/documentation and full commit SHA |
| **Nov 29, 17:00–21:00** | Capture demo with Clipchamp, real Condense evidence, AI narration if used | Accessible <=5-minute video link |
| **Nov 29, 21:00–22:30** | Final checks + submit official Google Form | Form receipt; links accessible in incognito |
| **Nov 29, 22:30–23:59** | Emergency buffer only | Deadline protection |

**Non-negotiable fallback:** If the telemetry lacks road-roughness fields, use a clearly labeled synthetic/licensed data source or approved enrichments; never claim an unavailable signal. If backend integration slips, retain a live Condense processing demo with as much valid app integration as available; never fabricate. Pace breaks/rest to preserve accuracy during the 48-hour event.

## November 28 — actual build milestones
### 00:31 IST: Kafka dashboard manual diagnostic publish/consume verified
- [x] Published one **diagnostic-only** record to `fleetguard-labs_raw-events`, partition 0, key `fleetguard-test-001`.
- [x] Fetched the same record from partition 0, offset 0, confirming dashboard publish and read work.
- [x] **Simulator→Kafka verified at ~00:56 IST**: initial blocker isolated with Condense mentor Abhishek: the simulator's configured Kafka password was incorrect. The correct credentials were entered privately in the connector configuration. Fresh `fleet_telemetry` records now appear in Kafka; screenshot of partition 0 shows Size 75, First Offset 0, Last Offset 74, with `TRUCK_001`/`TRUCK_004` payloads at offsets 1–6. No credentials saved in GitHub. The first record at offset 0 remains our manual diagnostic event.


- [x] **00:02 IST:** Created first team-prefixed Kafka topic `fleetguard-labs_raw-events` through Kafka Dashboard; screenshot confirms **2 partitions, replication factor 1, retention 30 minutes**.
- [ ] Open Condense **Library** and inspect **Data Simulator** settings.
- [x] **00:12 IST, November 28:** Deployed `FleetGuard Vehicle Simulator` (Fleet Tracking And Management, 1000 ms interval) to `fleetguard-labs_raw-events`; screenshot shows **Deployed Successfully** toast, green status and 1 running connector. **Kafka message delivery still pending verification.** Counts toward connector quota.
- [x] Verify real incoming Kafka messages by topic offsets and payload. **Resolved at ~00:56 IST after mentor call**: incorrect Kafka password in simulator's environment variables; actual vehicle records are now stored and readable in `fleetguard-labs_raw-events`. Observed fields include `event_type`, `asset_id`, `timestamp`, `speed_kmh`, `gps.latitude`, `gps.longitude`, heading and engine/vehicle metrics. **No accelerometer/vibration signal observed**; do not claim this data alone diagnoses potholes.
- [x] **~02:06 IST, November 28 — first genuine Condense Kafka→Kafka processing milestone verified.** `FleetGuard Road Signals` JavaScript transform v1.0.0 built and published with Docker image name `fleetguard-road-signals-1.0`, deployed as `FleetGuard Road Processor`, 1 replica, Running. Its logs showed 500 observations published with 0 skipped as of ~02:00. Kafka batch-fetch screenshot shows `fleetguard-labs_road-signals` Partition 0 **Size 882**, offsets 0–881, 10 retrieved records including `event_type: vehicle_observation` from `TRUCK_001` and `TRUCK_004`. This verifies real Kafka input → Condense transform code → Kafka output. Counts as the team's second deployed connector, including simulator.
- [ ] **Still pending:** back up Condense application source (`index.js`, `package.json`, lockfile, Dockerfile, `.gitignore`) to main GitHub repo; Condense's internal Git repository is NOT GitHub-connected. Connect processed output to thin Node API + React UI. Current simulator lacks vibration/accelerometer readings: don't imply confirmed pothole detection. Validate GPS against chosen road geography or provide clearly labeled synthetic road-condition evidence.
- [x] **~01:00 IST:** Created processed output Kafka topic `fleetguard-labs_road-signals` through Kafka dashboard. Success toast and both topics visible. Topic uses organizer defaults (2 partitions, replication factor 1, 30-minute retention); no processed messages yet.
- [ ] Next: inspect Condense Applications page and create a real transform to consume `fleetguard-labs_raw-events`, exclude the manual `diagnostic_test`, validate `fleet_telemetry`, and emit traceable processed vehicle observations to `fleetguard-labs_road-signals`. Add a separate explicitly synthetic/credible roughness source before claiming pothole detection.

## Recommended implementation order — during build window only
1. **Prove data flow:** actual simulator -> assigned Kafka topic; inspect received messages, not only connector status.
2. **Prove Condense processing:** transform real incoming events into an observable processed output topic; verify in Kafka and Condense logs.
3. **Build Node.js backend:** consume processed messages; expose application state; reconnect on broker interruption; keep credentials in env vars.
4. **Connect the map:** display real processed road evidence and visible status changes with a clear simulated/live demo label.
5. **Repair PR workflow:** support a simple meaningful repair lifecycle with understandable state and conflict handling.
6. **Road CI verification:** after a simulated repair, compare suitable before/after observations; report Passed / Failed / Insufficient Data with transparent thresholds and assumptions.
7. **Quality + submission:** run lint/build, manual full-flow test, reproduce from clean setup, redact secrets, document limitations, and record demo.

**Scope protection:** If the schedule is tight, prioritize a genuinely running Condense pipeline and one complete demonstrable road scenario before visual polish or more features.

## Condense onboarding check
- [ ] Accept invite from registered email -> create password -> email OTP -> select assigned organization -> Access Environment.
- [ ] Confirm correct team workspace and review starter kit / sample pipeline (allowed prebuild environment check).
- [ ] Sign into organizer-supplied Kafka portal; choose provided hackathon cluster, **not Add Cluster**.
- [ ] Note broker, security protocol, auth mechanism and exact team topic / consumer-group prefixes **privately**.
- [ ] Inspect actual telemetry fields and sample events before deciding the detection formula.
- [ ] In Condense: Library -> Data Simulator -> configure type, interval, topic, bootstrap and Kafka authentication -> deploy authorized sample.
- [ ] Confirm messages in Kafka, inspect offsets/payload and troubleshoot connection or ACL errors via logs.
- [ ] For custom code **during build**: Applications -> JavaScript -> editor/Git -> env configuration -> build/publish -> deploy -> observability.
- [ ] Use #condense-help / organizers if blocked; never post access keys in chat, public channels, code, demo or AI prompts.

**Limits from official rules:** maximum **10 deployed connectors** per team. Inactive uncommitted application drafts can be automatically deleted after **3 hours**; commit to Git regularly. Shared Kafka is temporary and has no availability guarantee.

## Rules and milestones
- **November 27, 2026:** kickoff listed for **9:30 PM IST** on Unstop (confirm with Discord for joining details or changes). Accept invitation; organizers say assigned workspaces may be enabled later. Permitted prebuild environment checks only.
- **November 28, 2026, 00:00 IST:** project-specific backend and streaming pipeline work may begin.
- **November 29, 2026, 23:59 IST:** official submission deadline. Submit early.
- Prebuilt **frontend** is permitted if disclosed; prebuilt project-specific **backend/pipeline** is not.
- Core ingestion/processing/transformation/routing must genuinely run on Condense; offline-only or decorative pipelines do not qualify.
- Use synthetic/licensed data; no sensitive data or secret values in Kafka topics or public artifacts.
- Only authorized team-prefix Kafka resources; no other teams' resources.
- AI tools are allowed with disclosure of tools, outputs and validation.
- Keep real commits and authorship; private repo during build is allowed, but make it **public** before submission.
- Add an appropriate permissive OSS license (e.g., MIT or Apache-2.0); validate third-party assets/licenses before submission.

## Video and presentation plan
- **Tool preference:** Microsoft Clipchamp for screen recording, editing and AI text-to-speech; optional OBS if screen capture needs more control.
- **Video maximum:** five minutes. Record **actual running** Kafka events -> Condense pipeline / transformed output -> visible React update -> repair / CI scenario.
- Clearly say which vehicles, roads and repairs are simulated, and which measurements / results are based on actual processed sample events.
- Prepare a narrated script, generate AI voice if used, and disclose AI-assisted narration.
- Export MP4, upload to a link judges can open (e.g., unlisted YouTube), test accessibility in an incognito window.
- Never show secrets in the video.

## Final submission checklist — official Google Form in Discord #announcements
- [ ] Team ID/name/members/leader contact.
- [ ] Project title, summary, user and mobility problem.
- [ ] Working Condense pipeline link or safe judge-access instructions.
- [ ] Architecture diagram including sources, Kafka, Condense stages, outputs, application and external services.
- [ ] Accessible demonstration video **<= 5 minutes**.
- [ ] Public GitHub repo link and **full commit SHA** to judge.
- [ ] Reproducible root README: setup, dependencies, environment variable names (not values), data generator, demo steps.
- [ ] Write-up: solution, tech stack, Condense usage, challenges, limitations and next steps.
- [ ] Reused code / assets / licenses / AI and outside help disclosure; maintain `AI_USAGE.md`.
- [ ] Optional live-app link.
- [ ] Verify secrets have never been committed (check git history), and links all work outside the team's account.
- [ ] Save Google Form submission receipt and timestamp. **Posting on Discord is not a submission.**

## Judging weights (Official Rules, Section 12)
- Condense effectiveness **30%**
- Mobility relevance and impact **25%**
- Technical completeness **20%**
- Innovation and creativity **15%**
- Presentation and clarity **10%**

## Working agreement
- Make one verifiable change at a time; inspect before editing and run checks.
- Assistant should propose and prioritize the next concrete task proactively within each active conversation. It cannot watch Discord or Codex in the background without a configured automation.
- Do not claim completion without evidence. Update this document after major milestones.
- The official rules and live organizer announcements supersede this planning document.
