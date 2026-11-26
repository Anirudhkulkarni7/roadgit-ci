# ROAD.GIT CI — AI Assistance and Reused Work Disclosure

> **Living record.** Update to reflect **actual** tools, outputs, human review, reused assets and final submission disclosures. This document is not proof of features or tests not yet performed.

## AI tools used before the official build window
| Tool | Usage | Human verification |
|---|---|---|
| OpenAI ChatGPT | Project ideation; product and architecture planning; learning Kafka / Condense concepts; frontend improvement guidance; documentation and submission planning. | User reviewed project direction and manually tested UI flows; technical claims about event schemas remain pending real environment access. |
| OpenAI Codex (in VS Code) | AI-assisted implementation and refinement of React/Vite/TypeScript frontend, including road map, repair-request UI, Road CI preview and road-to-repair navigation. | User reports five navigation checks passed, and `npm run lint` / `npm run build` passed after latest improvement. |

**Prebuilt frontend declaration:** The React frontend was developed **before November 28, 2026**, using AI assistance. It is a **static demo/prototype** based on hand-authored fixtures; no project-specific backend or Condense/Kafka processing was implemented in the prebuild work described here. This work must be explicitly disclosed in the official submission.

## Planned tools — not yet used / not yet confirmed
- **Microsoft Clipchamp:** proposed final screen recording, editing and optional AI text-to-speech narration. Record usage here **only if actually used**.
- **Condense Vapor assistant:** available according to the organizer tutorial. Record it here if used during implementation.
- Any other AI tools, assets or outside technical help: add only when actually used.

## Review and accountability
- [x] Manual navigation smoke test reported: all five cases passed.
- [x] Latest frontend lint and build reported successful.
- [ ] Confirm final working Kafka/Condense end-to-end behavior from messages, logs and outputs.
- [ ] Review custom transform and backend logic, assumptions, thresholds and edge cases.
- [ ] Record exact third-party assets, libraries, datasets, licenses and starter templates reused.
- [ ] Review final code for passwords, tokens, personal data and unsafe copy-pasted AI suggestions.
- [ ] Update this file and README with exact final AI use and code provenance before submitting.
- [ ] Disclose AI tools, reused frontend code/assets and any outside help in the official Google Form.

## Safety
Never paste credentials, access keys, team Kafka passwords, personal data or other teams' code into AI tools, public repositories, demo videos or screenshots.

## Submission wording (review and update for accuracy)
> We developed the frontend before the official build window and disclose it as reused prebuilt frontend work. OpenAI ChatGPT assisted with ideation, learning, architecture guidance and documentation; OpenAI Codex assisted in writing and refining the React frontend. We manually tested key UI flows and ran lint/build checks. We are responsible for the submitted implementation and will describe any additional AI use, code reuse and testing performed during the build.
