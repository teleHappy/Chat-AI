# Chat AI repository guide

Chat AI uses Next.js App Router, React, strict TypeScript, Supabase Auth and Postgres, and
the OpenAI Responses API. The [project constitution](.specify/memory/constitution.md) defines
the engineering requirements. The [feature spec](specs/001-chat-ai-app/spec.md) defines the
expected behavior and Figma acceptance states.

## Repository layout

| Path | Purpose |
| --- | --- |
| `src/app/` | App Router pages, the root layout, global styles, and route handlers under `api/`. |
| `src/proxy.ts` | Refreshes Supabase session cookies before rendering the home page. Protected routes verify the caller themselves. |
| `src/features/chat/` | The chat UI, conversation graph, browser state, and shared request and response schemas. |
| `src/lib/auth/` | Supabase client setup, session checks, and account operations. |
| `src/lib/server/` | OpenAI and fixture replies, streaming, account persistence, and guest history import. |
| `supabase/` | Local Supabase configuration, SQL migrations, and the signup email template. |
| `tests/unit/`, `tests/integration/`, `tests/e2e/` | Domain, API and database, and browser coverage. |
| `specs/001-chat-ai-app/` | The spec, implementation plan, contracts, task list, and validation evidence. |
| `.specify/`, `.agents/skills/` | Spec Kit configuration, constitution, scripts, and agent workflows. |

The original challenge scaffold lives in `index.html`, `css/`, `js/`, and `img/`.
Start application changes in `src/`.

## Run locally

Use Node.js 24 as pinned in `.nvmrc`. Run commands from the repo root.

```sh
nvm use
npm ci
CHAT_RESPONSE_MODE=fixture npm run dev
```

Open `http://localhost:3000`. Fixture mode gives you deterministic guest replies without an
OpenAI key or Supabase. Use **Ctrl+C** in the terminal to stop Next.js.

For local accounts and saved chats, start a Docker-compatible runtime, then run
`npx supabase start` and `npx supabase status`. Create `.env.local` from `.env.example` when
needed. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` from the
Project URL and Publishable key in the status output. Restart Next.js and use the Mailpit
URL from the same output to retrieve signup codes.

For live replies, set `CHAT_RESPONSE_MODE=openai`, `OPENAI_MODEL`, and `OPENAI_API_KEY` in
`.env.local`, then start with `npm run dev`. The inline `CHAT_RESPONSE_MODE=fixture` value
in the preview command overrides the file for that process. See the
[validation quickstart](specs/001-chat-ai-app/quickstart.md) for complete setup and smoke tests.

## Build, lint, and test

Run these four checks on the revision under review for feature completion:

```sh
npm run typecheck
npm run lint
npm test
npm run build
```

- Run `npm run test:unit` for Vitest unit and integration tests, including embedded Postgres
  checks. Run `npm run test:e2e` for Playwright tests.
- Install Playwright engines with `npx playwright install chromium firefox webkit` on a fresh
  machine. Stop the manual dev server before browser testing. Playwright launches a fixture-mode
  server on port 3100 from `playwright.config.ts`.
- Run `npm run start` after a successful build to serve the production build locally. Production
  requests that mutate data require `CHAT_APP_ORIGIN` to match the origin you use to open the app.

## Engineering conventions and PR expectations

- Follow the approved [implementation plan](specs/001-chat-ai-app/plan.md) and
  [API and UI contracts](specs/001-chat-ai-app/contracts/). Keep changes focused and reuse
  existing components, schemas, and domain helpers. Justify new dependencies and abstractions.
- Validate untrusted inputs at the API, provider, and database boundaries with the existing
  schemas. Keep client interactivity in client components and provider and session code on
  the server. Preserve existing contracts and handle failure, retry, and stale updates.
- Keep UI changes consistent with the Figma states and WCAG 2.2 AA. Verify keyboard and
  focus behavior, loading and error announcements, and reduced motion where relevant.
  Use the 375, 768, and 1440 px reference widths for responsive changes.
- In a PR, describe what changed and why, link the relevant spec or task, and list the checks
  run with their results. Include screenshots for visible changes and describe migration or
  configuration impact where applicable. Identify any validation that is still pending.

## Constraints and do-not rules

- Keep real keys and credentials out of tracked files, logs, and browser code. Use a Supabase
  publishable key in `NEXT_PUBLIC_*` settings. Keep OpenAI and privileged database keys server-only.
- Keep fixture replies in local development and test. Use disposable accounts and data for
  smoke tests. Treat live provider checks and hosted releases as separate operations.
- Keep guest histories in memory until authenticated import. Use the existing account-scoped
  read policies and guarded write functions for stored chats. Preserve reply branches,
  revision checks, and import replay safety.
- Get documented human approval before implementing significant changes to the stack,
  shared system boundaries, persistence model, or public contracts. Personal OpenAI key
  management requires its own approval. See the [constitution](.specify/memory/constitution.md).
- Resolve TypeScript errors at their source. Keep secrets, generated output, and unrelated
  edits out of the diff. Preserve tool-managed blocks and reviewer-owned checklist markers.

## Definition of done

1. Verify the change against explicit acceptance criteria through its normal entry points.
   Cover affected critical user journeys, including failure and recovery, with automated tests.
2. Run typecheck, lint, automated tests, and build on the revision being reviewed. Record
   the results and any required manual checks in the PR or the feature's validation record.
3. For UI behavior, record how accessibility and browser checks were performed. Use the
   [quickstart acceptance matrix](specs/001-chat-ai-app/quickstart.md#acceptance-runs-and-expected-outcomes)
   to identify the relevant scenarios. Record any blockers and leave affected criteria open.
4. Review the final diff and run `git diff --check`. For documentation-only changes, verify the
   paths, links, commands, and claims you changed against the repository. Mark a feature
   complete after its required checks and acceptance criteria pass.

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
