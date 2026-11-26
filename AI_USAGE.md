# ROAD.GIT CI — AI Assistance and Prebuilt Work Disclosure

> Living disclosure for Configure 2026. Keep this accurate and update it before final submission. This document does not claim that unfinished features are implemented.

## Project ownership and participant contributions

ROAD.GIT CI is a participant-directed hackathon project. The participant:
- Chose and refined the product direction, feature priorities and demo scope through iterative planning.
- Specified desired UI behavior, provided implementation tasks and evaluated the resulting application.
- Manually tested the five road-to-repair navigation scenarios and reported that all passed.
- Ran and reported successful frontend lint and production build checks.
- Managed the local project workflow and GitHub commits/pushes.

These are real contributions; they should not be reduced to “only testing.” Equally, this section does **not** claim that every line of code was manually written by the participant.

## AI assistance actually used

| Tool | How it was used |
| --- | --- |
| **OpenAI ChatGPT** | Brainstorming and refining the project concept, discussing architecture and hackathon requirements, explaining Condense/Kafka concepts, preparing frontend implementation guidance and project documentation. |
| **OpenAI Codex (VS Code)** | AI-assisted generation and refinement of substantial parts of the prebuilt React/Vite/TypeScript frontend, including the illustrative road map, repair-request UI, sample Road CI views and road-to-repair navigation. |

**Human validation to date:** Five road-to-repair navigation scenarios manually tested successfully; `npm run lint` and `npm run build` reported successful. No claim is made that the real streaming pipeline was tested.

## Prebuilt frontend disclosure

The React frontend was created **before the official November 28, 2026 build window**, with AI coding assistance. The three screens are currently static illustrative previews, using fictional road segments and hand-authored sample data. The project-specific backend and Condense/Kafka streaming system were **not** part of that prebuilt frontend work.

Prebuilt frontend work is permitted under the hackathon rules when disclosed. The project-specific backend and pipeline must be developed inside the official build window.

## Other tools and reused assets

- **Microsoft Clipchamp** is planned for the final demo video, including optional text-to-speech. Disclose its actual use only if used.
- **Condense Vapor** is available per organizer materials. Add it here if used during implementation.
- Before submission, document any starter templates, third-party assets, models, datasets and licenses actually reused. Don't invent credits or omit material reuse.

## Final review checklist

- [x] Record prebuilt frontend and ChatGPT/Codex assistance.
- [x] Record user-reported five successful manual navigation checks and passing lint/build.
- [ ] Update this file to reflect actual AI assistance during the 48-hour build, including any generated backend/Condense code.
- [ ] Validate and document real Kafka/Condense behavior, backend integration and any claimed verification results.
- [ ] List significant third-party code, datasets, assets, licenses and outside assistance.
- [ ] Keep all passwords, tokens and personal data out of Git, screenshots, video and AI prompts.
- [ ] Include accurate AI/prebuilt-work declarations in the final Google submission form and README.

## Suggested final submission language — revise to match completed work

> ROAD.GIT CI was developed through a participant-directed workflow with AI coding assistance. The participant defined and refined features, coordinated implementation and validated the resulting application. OpenAI ChatGPT supported planning, technical guidance and documentation; OpenAI Codex assisted with substantial React frontend implementation. The frontend was prepared before the official build window, as permitted by the rules. We will disclose any further AI-assisted work and provide evidence of the working Condense pipeline in the final submission.
