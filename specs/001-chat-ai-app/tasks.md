---
description: "Implementation checklist for the Chat AI application"
---

# Tasks — Chat AI Application

**Input** — [Specification](spec.md), [implementation plan](plan.md), [research](research.md),
[data model](data-model.md), [API contract](contracts/chat-api.md), [UI contract](contracts/chat-ui.md),
and [validation quickstart](quickstart.md).

**Tests** — The spec requires automated coverage of critical behaviors. In each phase, write
the listed tests against the contracts and verify that they fail for the expected reason before
implementing the corresponding behavior. Use fixture replies for deterministic tests.

## Format

`- [ ] TNNN [P?] [USn?] Action with repository-relative file paths`

`[P]` marks tasks that can run concurrently with their named peers once their prerequisites pass.
Story labels refer to the original story numbers in the spec. Within a phase, follow ID order
and the explicit dependencies below.

## Path Conventions

Use `src/app/` for the Next.js shell and route handlers, `src/features/chat/` for chat state and UI,
`src/lib/` for auth and server boundaries, `supabase/migrations/` for database changes, and
`tests/` for verification. A path in a task identifies the implementation target or its evidence
record. The original Figma export is available locally as `chat-ai-figma.fig`.

## Phase 1 — Setup

**Purpose** — Record human approval and establish the application and test entry points.

- [x] T001 Obtain human review of research decisions D1–D5, including expected impact, and record the approved decisions, reviewer and date in `specs/001-chat-ai-app/plan.md`. Complete this before starting implementation in T002.
- [ ] T002 Set up Node 24, Next.js 16, React 19, strict TypeScript and the planned dependencies in `.nvmrc`, `package.json`, `package-lock.json`, and `tsconfig.json`. Add the dev, typecheck, lint, test, and build scripts from the quickstart.
- [ ] T003 [P] Configure ESLint, Vitest and Playwright in `eslint.config.mjs`, `vitest.config.ts`, and `playwright.config.ts`. Set up the fixture-mode test server and Chromium, Firefox and WebKit projects.
- [ ] T004 [P] Define development and fixture settings and keep secrets out of tracked config in `.env.example`, `.gitignore`, and `src/lib/server/env.ts`. Validate the deployment configuration and reject fixture mode in deployed environments.

## Phase 2 — Foundations

**Purpose** — Build the shared domain and the browser/server contract used by each story.

- [ ] T005 [P] Add unit cases for graph validation, stale writes, and out-of-order generation transitions in `tests/unit/chat-document.test.ts`, driven by [data-model.md](data-model.md#invariants).
- [ ] T006 [P] Create the mounted chat shell and global styles in `src/app/layout.tsx`, `src/app/page.tsx`, and `src/app/globals.css`. Carry over the challenge attribution and favicon from `index.html` and `img/favicon.ico`, and leave named slots for chat navigation, composer, and account UI.
- [ ] T007 Implement and validate the shared graph in `src/features/chat/document.ts` for [data-model.md](data-model.md#conversation-document) fields `Chat document.schemaVersion`, `Chat document.rootTurnId`, `Chat document.turns`, `Chat document.reply versions`, `Turn / prompt.id`, `Turn / prompt.exact prompt text`, `Turn / prompt.source`, and `Turn / prompt.creation time`. Enforce graph integrity and supported schema-version handling.
- [ ] T008 Implement reply relationships and attempt transitions in `src/features/chat/document.ts` and `src/features/chat/attempt.ts` for [data-model.md](data-model.md#conversation-document) fields `Turn / prompt.ordered version IDs`, `Turn / prompt.selected version ID`, `Turn / prompt.latest attempt reference`, `Reply version.id`, `Reply version.parent turn ID`, `Reply version.exact source text`, `Reply version.created time`, `Reply version.vote`, `Reply version.next turn ID`, `Generation attempt.requestId`, `Generation attempt.kind`, `Generation attempt.target turn ID`, `Generation attempt.start/expiry timestamps`, `Generation attempt.state`, `Generation attempt.partial response text`, and `Generation attempt.committed reply version`.
- [ ] T009 Implement typed request, streamed event, and safe-error schemas for the reply route in `src/features/chat/reply-protocol.ts`. Add shared origin, request-size, and private-cache handling in `src/lib/server/http.ts` using [chat-api.md](contracts/chat-api.md).

**Checkpoint** — A running shell and validated state and protocol support story work.

## Phase 3 — User Story 1 — Start a chat and receive a reply (P1, MVP)

**Goal** — Start a guest conversation, send an example or typed prompt, and receive or retry a reply.

**Independent test** — Use the fixture responder in a fresh guest session. Send a quickstart and a
typed follow-up, then exercise a delayed reply, a failure and retry, and auto-scroll and jump behavior.

### Tests

- [ ] T010 [P] [US1] Add reply API contract tests for accepted, delta, and terminal events, bounded guest context, invalid requests, and premature disconnect in `tests/integration/replies.test.ts` (FR-002, FR-003).
- [ ] T011 [P] [US1] Add browser coverage for quickstarts, blank and multiline drafts, immediate pending state, successful streaming, retry of the same prompt, and scroll behavior in `tests/e2e/guest-chat.spec.ts` (FR-001–FR-004, SC-001).

### Implementation

- [ ] T012 [P] [US1] Implement the mounted guest reducer in `src/features/chat/guest-session.ts` using [data-model.md](data-model.md#account-and-sessions) fields `Guest session.chat graphs`, `Guest session.drafts`, `Guest session.selected chat`, and `Guest session.transient UI state`. Handle local pending, completed, failed, and stale reply events, and prepare context for follow-ups.
- [ ] T013 [P] [US1] Implement the server-only OpenAI Responses driver and deterministic delay, code, failure and interruption fixtures in `src/lib/server/openai.ts` and `src/lib/server/reply-fixtures.ts`. Translate provider terminal outcomes and enforce the configured request, context, token, and duration bounds.
- [ ] T014 [P] [US1] Build the welcome and composer components in `src/features/chat/Welcome.tsx` and `src/features/chat/Composer.tsx`. Wire the four quickstarts and typed prompts to a shared submit action, disable blank Submit, and keep long-draft overflow inside the composer.
- [ ] T015 [US1] Connect the guest reply contract to the driver in `src/app/api/replies/route.ts` after T013. Apply origin and payload checks, map initial rejections and stream failures, and carry the request identifier through each event.
- [ ] T016 [US1] Integrate the guest reducer, route and composer after T012, T014 and T015 in `src/features/chat/ChatShell.tsx`, `src/features/chat/Transcript.tsx` and `src/app/page.tsx`. Display immediate dots, stream and retry state, the FR-003 error copy, and scroll tracking with Jump to bottom.

**Checkpoint** — The welcome-to-reply flow works as a guest, including failures, retries and scrolling.

## Phase 4 — User Story 2 — Use, rate, and regenerate responses (P1)

**Goal** — Copy an answer or its code, vote for a version, and switch between regenerated branches.

**Independent test** — Use a fixture with fenced code and multiple turns. Copy the reply and its
code, rate the new version, and switch between earlier and newer continuations after regenerating
an earlier reply. Verify failed regeneration leaves the active branch available.

### Tests

- [ ] T017 [P] [US2] Extend the reply route contract suite in `tests/integration/replies.test.ts` for regeneration context, failed attempts preserving the selected version, and a successful new sibling after retry (FR-007, FR-008).
- [ ] T018 [P] [US2] Add domain cases for previous and next version, vote isolation, branch follow-ups and exact fenced-code extraction in `tests/unit/reply-versions.test.ts` (FR-005–FR-008).
- [ ] T019 [P] [US2] Add browser cases for whole-response copy, raw-code copy, recoverable clipboard failure, version controls, and branch restoration in `tests/e2e/reply-actions.spec.ts` (FR-005–FR-008, SC-002).

### Implementation

- [ ] T020 [P] [US2] Implement active-path traversal, append and select sibling versions, version voting and branch restore in `src/features/chat/reply-versions.ts`. Build generation context only through the target turn for regeneration.
- [ ] T021 [P] [US2] Render safe Markdown and language-labelled fenced blocks in `src/features/chat/ReplyContent.tsx` and `src/features/chat/code-block.ts` using [data-model.md](data-model.md#conversation-document) fields `Code block.language tag` and `Code block.raw block value`. Keep HTML and remote media out of replies, provide the plain-text fallback, and copy the raw block.
- [ ] T022 [US2] Complete regeneration and feedback UI wiring after T020 and T021 in `src/features/chat/ReplyActions.tsx`, `src/features/chat/Transcript.tsx`, and `src/features/chat/ChatShell.tsx`. Add full-response copy, up/down vote, version index and bounded previous/next controls, and connect regeneration to the reply stream and retry handling.

## Phase 5 — User Story 5 — Use chat across screen sizes and interaction modes (P1)

**Goal** — Make guest chat, history navigation, and response controls usable across input modes and layouts.

**Independent test** — Open the guest shell with seeded history and code replies at 375, 768 and
1440 px. Exercise navigation, composer states, failure feedback, keyboard focus and reduced motion.
Use fixture account states for layout coverage until US3 adds live auth.

### Tests

- [ ] T023 [P] [US5] Add the responsive UI contract cases in `tests/e2e/layout-states.spec.ts` for desktop sidebar, narrow drawer, welcome card rows, long drafts, selected chips, code overflow and toast state at the Figma widths (FR-016, FR-017).
- [ ] T024 [P] [US5] Add automated accessibility cases in `tests/e2e/accessibility.spec.ts` for drawer and dialog focus, named icon controls, keyboard actions, live status and reduced motion. Include axe scans for the principal fixture states (FR-018).

### Implementation

- [ ] T025 [P] [US5] Build the responsive navigation in `src/features/chat/Sidebar.tsx`, `src/features/chat/NavigationDrawer.tsx`, and `src/features/chat/navigation.css`. Provide persistent desktop history, mobile/tablet drawer, focus return, selected chips and a fallback for long titles.
- [ ] T026 [P] [US5] Implement shared focus, status and toast behavior in `src/features/chat/ChatDialog.tsx`, `src/features/chat/ChatStatus.tsx`, and `src/features/chat/ChatToast.tsx`. Keep announcements tied to operation transitions and make dialog content reachable at narrow widths.
- [ ] T027 [US5] Integrate the navigation and status components after T025 and T026 in `src/features/chat/ChatShell.tsx`, `src/features/chat/Composer.tsx`, `src/features/chat/ReplyActions.tsx`, and `src/features/chat/chat.css`. Apply the Figma layout and control states, preserve keyboard and touch access, and respect reduced motion in reply and scroll handling.

## Phase 6 — User Story 3 — Find chats and keep them with an account (P2)

**Goal** — Reopen past conversations, and transfer guest chats into an account once after signup or sign-in.

**Independent test** — Start two guest chats. Cancel an exit, fail sign-in, complete same-document
signup or sign-in, interrupt and replay an import, and reopen saved history in a later session.
A second account cannot read or mutate the first account's chats.

### Tests

- [ ] T028 [P] [US3] Add account and session API contract tests for sign-up, confirmation, sign-in, sign-out, and safe errors in `tests/integration/auth.test.ts` (FR-011–FR-013).
- [ ] T029 [P] [US3] Add history and mutation tests in `tests/integration/account-chats.test.ts` covering sorted pagination, two-account isolation, denied direct table writes, caller-scoped database function writes, invalid envelopes, generation claims, duplicate requests, expired attempts, and stale revisions at both the app and database boundaries (FR-007–FR-010, FR-012).
- [ ] T030 [P] [US3] Add bounded guest import contract tests in `tests/integration/guest-import.test.ts` for malformed graphs, interrupted attempts, atomic batch behavior, caller ownership, insert-only replay, and preservation of newer account updates (FR-013).
- [ ] T031 [P] [US3] Add guest exit, authentication, history loading, migration, account settings, and sign-out journeys in `tests/e2e/account-history.spec.ts`. Cover cancel/leave, stale history responses, failed sign-in, import retry, and isolation of a late guest reply after the transfer snapshot (FR-009–FR-013, SC-003).

### Implementation

- [ ] T032 [P] [US3] Add the owner-scoped table, ordering index, read policies, and restricted authenticated write functions in `supabase/migrations/0001_account_chats.sql`. Revoke direct browser-role mutations, enforce caller ownership, revision, active-attempt and document-envelope rules, and generate types in `src/lib/server/database.types.ts`. Implement [data-model.md](data-model.md#stored-account-chat) fields `Stored account chat.owner_id`, `Stored account chat.chat_id`, `Stored account chat.title`, `Stored account chat.created_at`, `Stored account chat.updated_at`, `Stored account chat.revision`, `Stored account chat.document`, and `Stored account chat.generation`.
- [ ] T033 [P] [US3] Configure the Supabase auth clients, cookie refresh and local emailed confirmation code in `src/lib/auth/session.ts`, `src/proxy.ts`, `supabase/config.toml`, and `supabase/templates/confirm-signup.html`. Implement [data-model.md](data-model.md#account-and-sessions) fields `Account.verified account UUID`, `Account.email verification`, `Account.password credentials`, and `Account.session expiry` through Supabase-managed identity.
- [ ] T034 [US3] Expose origin-checked auth mutations after T033 in `src/app/api/auth/signup/route.ts`, `src/app/api/auth/confirm/route.ts`, `src/app/api/auth/signin/route.ts`, and `src/app/api/auth/signout/route.ts`. Establish or clear the session in the mounted shell and return safe field and form errors.
- [ ] T035 [US3] Implement owner-scoped listing, loading and revision-checked writes after T032 and T033 in `src/lib/server/account-chats.ts`, `src/app/api/chats/route.ts`, and `src/app/api/chats/[chatId]/route.ts`. Route writes through the approved database functions, validate full graphs and return conflicts safely for stale updates.
- [ ] T036 [US3] Extend the reply route after T035 in `src/app/api/replies/route.ts` and `src/lib/server/account-generation.ts` to claim signed-in attempts, derive context from the stored branch, reconcile duplicates or expired attempts, and commit through a guarded write before emitting completion.
- [ ] T037 [US3] Implement the authenticated import after T035 in `src/app/api/chats/import/route.ts` and `src/lib/server/guest-import.ts`. Validate and atomically insert the [data-model.md](data-model.md#conversation-document) fields `Guest import.stable guest chat IDs` and `Guest import.transferable graphs`. Preserve branch history and votes across replay and normalize interrupted attempts for retry.
- [ ] T038 [P] [US3] Build signup, confirmation, sign-in, settings, and the guest leave warning in `src/features/chat/AccountViews.tsx` and `src/features/chat/GuestLeaveDialog.tsx`. Wire their auth actions after T034, preserve focus on cancellation, and make account controls reachable from the sidebar.
- [ ] T039 [US3] Integrate account and guest mode after T036–T038 in `src/features/chat/ChatShell.tsx`, `src/features/chat/guest-session.ts`, `src/features/chat/Sidebar.tsx`, and `src/features/chat/useChatHistory.ts`. Implement [data-model.md](data-model.md#account-and-sessions) field `Guest session.guest import status`. Pin and title new chats, load history with stale-response guards, settle or cancel guest replies before taking the transfer snapshot, ignore late guest events, and bind retries to the verified account. Clear the snapshot after acknowledgement and prior account state on sign-out.

## Phase 7 — User Story 4 — Use a personal OpenAI key when required (P3, optional)

**Goal** — Support validated personal keys if this optional scope is selected.

**Independent test** — In key-required mode, exercise missing, rejected, valid and unavailable key
validation from a guest prompt and from account settings. Verify cancellation and one-time resume.
Disable the mode and verify chat works without a personal key.

**Entry condition** — Run this phase only if the user selects FR-014 and FR-015. The baseline
release can proceed directly from US3 to final verification.

### Decision and tests

- [ ] T040 [US4] Obtain approval for the optional credential design and record it in `specs/001-chat-ai-app/research.md`. Document validation, separate guest and account lifetimes, encrypted account storage, rotation, secret handling, and the proposed extension of `specs/001-chat-ai-app/contracts/chat-api.md` before implementation.
- [ ] T041 [P] [US4] Add optional credential contract tests in `tests/integration/personal-key.test.ts` for valid/invalid/unavailable validation, session expiry, concealed settings and exclusion from guest imports and logs (FR-014, FR-015).
- [ ] T042 [P] [US4] Add fixture-based browser tests in `tests/e2e/personal-key.spec.ts` for the key dialog, FAQ expansion, cancellation, error and retry, one-time prompt resume, and disabled-mode flow (SC-006).

### Implementation

- [ ] T043 [P] [US4] Implement validation and the approved credential lifecycle in `src/lib/server/personal-key.ts` and `src/app/api/personal-key/route.ts`, following the approved storage design and [data-model.md](data-model.md#invariants) fields `Personal key.lifetime`, `Personal key.secret storage`, and `Personal key.exclusions`.
- [ ] T044 [P] [US4] Build the optional key modal, FAQ and settings panel in `src/features/chat/PersonalKeyDialog.tsx` and `src/features/chat/PersonalKeySettings.tsx` against the approved credential contract and Figma states.
- [ ] T045 [US4] Integrate the optional mode after T043 and T044 in `src/features/chat/ChatShell.tsx`, `src/features/chat/AccountViews.tsx`, and `src/app/api/replies/route.ts`. Redirect signed-in users to the setting when needed, resume the guest prompt once after validation, and preserve the ordinary deployment-key flow when the mode is disabled.

## Phase 8 — Polish and Cross-Cutting Verification

**Purpose** — Collect acceptance evidence for the baseline and any selected optional scope.

- [ ] T046 [P] Run the in-scope Figma sections and branded Chrome, Firefox, and Safari smoke checks at the reference widths and between them. Record frame comparisons, real clipboard checks, keyboard and screen reader findings, reduced motion, zoom/reflow, and WCAG 2.2 AA results in `specs/001-chat-ai-app/validation.md` (SC-004).
- [ ] T047 [P] Collect the 20 prompt timings and the five-participant first-attempt task results from `specs/001-chat-ai-app/quickstart.md`. Until both are collected, leave SC-001 and SC-005 open. Save the timing and participant results in `specs/001-chat-ai-app/validation-metrics.md`.
- [ ] T048 [P] Verify the live development provider flow and guest/account privacy boundaries from `specs/001-chat-ai-app/quickstart.md`. Before public exposure, configure and verify the host's shared guest rate limit and project usage controls for `src/app/api/replies/route.ts`. Record the provider check and operational limits in `specs/001-chat-ai-app/validation-operations.md`.
- [ ] T049 Use `specs/001-chat-ai-app/validation.md`, `specs/001-chat-ai-app/validation-metrics.md`, and `specs/001-chat-ai-app/validation-operations.md` to locate failed checks and their affected implementation files. Fix the recorded issues and rerun the corresponding scenarios from `specs/001-chat-ai-app/spec.md`.
- [ ] T050 Run `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build` on the final revision. Record each result and the SC-001–SC-006 disposition with evidence links in `specs/001-chat-ai-app/validation.md`. SC-006 applies if US4 ships. Mark the feature complete when the constitution's gates and in-scope criteria pass.

## Dependencies and Execution Order

### Phase dependencies

```text
Human approval → Setup → Foundations → US1 guest chat
                                        → US2 reply versions
                                        → US5 responsive and accessible interaction
                                        → US3 private history and guest import
                                             ├──→ Baseline verification
                                             └──→ US4 approval and optional key support → Verification
```

Read the central stack top to bottom for integration order. Tests and isolated files may start
earlier according to the prerequisites below. All baseline phases feed final verification.

### User story dependencies

| Story | Prerequisite for integration | Independent test setup |
| --- | --- | --- |
| US1 | Foundations | Fixture provider and fresh guest document. |
| US2 | US1 streamed replies | Seed a fixture graph with distinct continuations and fenced code. |
| US5 | US1 shell and US2 response controls | Seed history and account display states locally. Repeat integrated account states after US3. |
| US3 | US1 shell and stream, US2 branch rules, US5 navigation and dialog wiring | Isolated Supabase/test inbox and two test accounts. |
| US4 | US1 prompt flow, US3 settings, and separate approval T040 | Stub key validation and test both mode settings. |
| Verification | All baseline stories and US4 if selected | Use the fixture and manual runs described in the quickstart. |

### Within each phase

- Finish T002 before T003 and T004. After setup, T005 and T006 can start together. Complete T005 before T007. T008 follows T007, and T009 follows the shared graph and attempt types.
- Each group of tests can run concurrently on distinct files. Start the corresponding implementation once its test expectations are established.
- Finish models before services, services before route handlers, and route handlers before integrating the browser. The setup inventory and contract links above define the inputs for each task.
- In US3, T038 can run with account persistence work after T034. In US4, T043 and T044 can run after both test tasks and the approval record. T049 follows the three verification runs, and T050 follows fixes and rechecks.

## Parallel Examples

| Story or phase | Tasks that can run together | Shared prerequisite |
| --- | --- | --- |
| US1 | T010 and T011. T012, T013 and T014. | Foundation complete for tests. Test expectations in place for implementation. |
| US2 | T017, T018 and T019. T020 and T021. | US1 route and shell for contract tests and integration. |
| US5 | T023 and T024. T025 and T026. | US1 and US2 fixture states. |
| US3 | T028 through T031. T032 and T033. T038 alongside T035 or T036. | Story contracts. Auth route T034 before T038. |
| US4, optional | T041 and T042. T043 and T044. | D6 approval T040, and test expectations before implementation. |
| Final verification | T046, T047 and T048. | Baseline integrated, plus optional scope if selected. Separate evidence files. |

## Implementation Strategy

### MVP first

Complete T001–T016 and demonstrate a guest going from the welcome screen to a streamed answer,
including a failed prompt and retry. Validate SC-001 with the deterministic fixture.

### Incremental delivery

Add reply actions and branch handling, then responsive and accessible navigation, followed by
accounts and private history. Verify each story at its checkpoint. Decide separately whether
to include personal keys. The guest MVP is the first demonstration milestone. The baseline
feature is complete after all required stories and final checks pass.

## Notes

The human architecture review in T001 is required by the constitution. Optional performance
optimization remains a stretch goal under the spec. Any public deployment of the MVP requires
the operational checks in T048.
