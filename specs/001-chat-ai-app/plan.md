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
| Human architecture approval | Record significant proposals before implementation. | D1–D5 document stack, boundaries, persistence, dependencies, and interface choices. Human approval is pending. Planning can complete. Implementation of those decisions requires a reviewer and approval date on record. D6 needs its own review if selected. |

No unresolved constitution violations were found in the proposed design. The approval gate remains
open for implementation.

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
and account writes under the caller's authenticated permissions.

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
