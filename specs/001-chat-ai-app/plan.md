# Implementation Plan — Chat AI Application

**Branch** — `main` (Git checkout). Spec Kit resolved `001-chat-ai-app` from the feature pointer.

**Date** — 2026-12-15

**Spec** — [Chat AI specification](spec.md)

## Summary

Build the responsive Figma chat UI as a single Next.js application. A browser-resident guest
conversation can be saved into an account after in-app authentication. A server route streams
AI replies and, for signed-in users, persists the selected conversation branch and its
alternatives in private Supabase Postgres storage. The plan covers sign-up, sign-in, account
settings, and history. Personal OpenAI key management remains optional.

## Technical Context

| Area | Proposed approach |
| --- | --- |
| Language and runtime | Strict TypeScript, Node.js 24 LTS, npm lockfile, React 19 |
| Primary dependencies | Next.js 16 App Router, Supabase JS and SSR adapters, OpenAI SDK, Zod for runtime boundaries, react-markdown, and highlight.js core with explicitly registered languages |
| UI | Plain CSS and semantic HTML. Reuse starter assets and attribution. Use Figma states at 375, 768, and 1440 px as reference fixtures. |
| Storage | In-memory guest graph scoped to the mounted document. Account-owned Postgres chat rows with a versioned JSON graph, RLS, and optimistic revisions. Supabase Auth manages account identity. |
| Testing | Vitest for domain and boundary tests, Playwright for end-to-end flows, and axe plus keyboard, screen reader, and branded-browser review for WCAG 2.2 AA |
| Target platform | HTTPS web app on a Node runtime that streams responses, with Chrome, Firefox, and Safari support |
| Performance | SC-001 requires a waiting state before replies and an initial local paint within 250 ms for at least 95% of 20 scripted successful submissions. Keep progressive reply rendering separate from scroll and status announcements. |
| Constraints | Server-only deployment credential, bounded generation requests, no durable guest history, per-account access checks, design fidelity subject to WCAG 2.2 AA |
| Scale and scope | One app, two user modes, one text provider, and 12 Figma state sections. Personal key management and performance optimization are optional under the spec. |

## Constitution Check

| Rule | Before design | After Phase 1 |
| --- | --- | --- |
| Type safety | Use strict TypeScript and runtime validation at trust boundaries. | The contracts define discriminated messages and error outcomes. Schemas validate request bodies, stream events, imports, and stored graph versions. |
| WCAG 2.2 AA | Treat accessibility as an acceptance gate for every UI state. | The UI contract and quickstart require keyboard, screen reader, reduced motion, contrast, and reflow checks as well as automated scans. |
| Simplicity and dependencies | Keep one app, one data service, and native controls. | Each dependency has one concrete role. One aggregate per chat preserves continuation data with a single conditional write, without an event store or shared state library. |
| Critical behavior tests | Automate core journeys and failure recovery. | The quickstart maps tests to request timing, retries, branches, clipboard, guest exit, migration, and account isolation. |
| Verifiable acceptance | Use the 18 requirements, Figma matrix, and SC-001 through SC-006. | The quickstart defines repeatable fixtures, browser matrix evidence, and manual checks for the criteria. |
| Completion gates | Require type checking, lint, automated tests, and build. | Separate commands and a record of their results are specified for the revision under review. |
| Human architecture approval | Record significant proposals before implementation. | The project owner approved D1–D5 with the review changes on 2026-12-15. D6 needs its own review if selected. |

Human architecture approval is recorded. T001 is complete.

### Architecture Review

**Approved scope** — D1–D5 with the database write boundary and guest handoff rules below.
The initial release includes accounts and saved history. Personal OpenAI keys remain under D6.

| Decision | Expected impact |
| --- | --- |
| D1 — One Next.js application on Node 24 | Replaces the static starter entry point with a typed browser and server app while carrying forward applicable assets and attribution. One project owns development commands, deployment and same-origin requests. |
| D2 — Supabase Auth and in-memory guest state | Requires an email confirmation setup and isolated test accounts. Keeping signup and sign-in in the mounted chat shell lets users transfer guest history. A reload or completed exit ends the guest session. Before import, settle or cancel in-flight guest requests and snapshot the transferable graph. A late guest result cannot modify the imported graph or the new account's state. Keep a failed import snapshot bound to the verified account for retry. |
| D3 — Versioned Postgres document per chat | Preserves reply continuations and supports conditional writes in one row. Keep row-level security for reads and explicitly revoke browser-role table mutations. Use narrow authenticated database functions for writes, with database-side caller ownership, revision, active-attempt, and document-envelope checks. Validate the full document in the app and treat stored content as untrusted. This keeps the deployment service-role key out of request paths. |
| D4 — Server-side OpenAI streaming | Adds a single text provider and a deployment-owned key. Public guest access depends on verified shared request limits and provider usage controls. Fixture-based development can start without a live key. |
| D5 — Safe Markdown, exact code copy, accessible controls | Uses a limited renderer and highlighter alongside native controls. Requires branded browser, keyboard, screen reader and Figma review alongside automated checks. |

The D3 change closes a gap in the original proposal. Ownership policies govern which rows a
role can update, while grants determine which operations it can perform. Keeping direct table
writes available to signed-in browsers would leave application-only revision checks outside some
write paths. Use narrowly granted functions with an explicit ownership check and a fixed search
path wherever elevated execution is required. An integration test should cover both rejection
of direct writes and successful caller-scoped writes through the approved contract.
[Supabase Data API security](https://supabase.com/docs/guides/api/securing-your-api) ·
[Supabase database function security](https://supabase.com/docs/guides/database/functions#secure-a-database-function)

**Approval record** — Approved by the project owner on 2026-12-15 in this conversation.
The recorded decision was “Approve D1–D5 with the review changes.”

## Project Structure

### Documentation (this feature)

```text
specs/001-chat-ai-app/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── chat-api.md
│   └── chat-ui.md
└── checklists/
    └── requirements.md
```

### Source Code (repository root)

```text
src/
├── app/                     # Root chat shell, account views, and route handlers
├── features/chat/           # Conversation state, chat controls, and reply presentation
└── lib/
    ├── auth/                # Supabase session integration
    └── server/              # OpenAI streaming driver and account data operations
supabase/
└── migrations/               # Chat rows, constraints, indexes, and ownership policies
tests/
├── unit/                    # Domain invariants, validation, stream and recovery behavior
├── integration/             # Authenticated database and import behavior
└── e2e/                     # Browser flows and Figma fixture verification
```

**Structure decision** — One app with same-origin route handlers, one shared chat domain,
and account writes through narrowly granted database functions under the caller's authenticated identity.

## Implementation Sequence

1. Establish the application shell, test tooling, responsive navigation, and accessible
   status and dialog primitives. Cover welcome, composer, history, loading, error, and scroll states.
2. Connect guest chat to the streaming contract through a deterministic test responder.
   Add copy, votes, fenced code and reply versions with isolated continuations. Verify the
   same path with the server-side OpenAI driver.
3. Add Supabase sign-up, sign-in, settings, and sign-out in the mounted shell. Add RLS-backed
   chat routes, conditional writes and guest history import. Exercise sign-in and sign-up
   from guest mode, failed and replayed imports, and two-account isolation.
4. Review all baseline Figma states at their reference dimensions, verify accessibility and
   branded browsers, and capture success-metric and completion evidence.

## Complexity Tracking

No exceptions.
