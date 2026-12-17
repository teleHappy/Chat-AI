# Validation Quickstart — Chat AI Application

Run these commands from the repository root. Use disposable data and test accounts.
The fixture-mode preview and automated suite can run without live provider credentials.
Database policy and mutation tests run the migration in embedded Postgres (PGlite), and
browser account scenarios use mocked auth and history responses. A live account smoke
test requires a configured Supabase instance and mail service.

## Prerequisites

- Node.js 24 LTS and npm. With nvm, run `nvm use 24`. The current workspace has Node 24
  installed under nvm, while its default shell currently reports Node 18.
- Supabase CLI and a running Docker-compatible runtime for local tests, or an isolated
  Supabase project configured for test email and database access. The current shell did not
  find a Docker CLI. For an isolated hosted project, apply migrations to that project and
  use its public URL and publishable key in the app environment.
- A disposable mail inbox. For the local path, configure the app to use a code in the
  Supabase confirmation email and retrieve the code from the local mail viewer. In hosted
  environments, use a supported custom email configuration for the confirmation template.
- The [Figma reference](spec.md#figma-state-acceptance-criteria), an installed Chrome, Firefox
  and Safari for manual checks, and Playwright's browser binaries.
- For one live provider smoke check, a server-side OpenAI project key and a text model ID
  enabled for that project. Routine tests use the deterministic local responder.

## Local setup and required checks

1. From a clean checkout of the implementation, install dependencies with `npm ci` and
   run `npx playwright install chromium firefox webkit`. Start local Supabase with
   `supabase start`, then apply pending migrations to the local stack with `supabase migration up`.
   Use `supabase status` to locate local connection and mail viewer details.
2. Copy `.env.example` to `.env.local`. Set `NEXT_PUBLIC_SUPABASE_URL` and
   `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` from the local or isolated test project. Use
   `CHAT_RESPONSE_MODE=fixture` for deterministic testing. The fixture mode must be restricted
   to local/test deployments. For the live smoke check in development, set
   `CHAT_RESPONSE_MODE=openai`, server-only `OPENAI_API_KEY` and `OPENAI_MODEL`. Set
   `CHAT_APP_ORIGIN` to the canonical HTTPS origin for production mutations. Keep privileged
   database and OpenAI keys in server-only configuration.
3. Run `npm run dev` and open `http://localhost:3000`. For the automated suite, stop that
   manual server, select fixture mode, and let the Playwright configuration launch its
   isolated test server. Use an isolated auth/database instance with test fixtures loaded.
4. Run all four checks on the revision being reviewed.

```sh
npm run typecheck
npm run lint
npm test
npm run build
```

The `typecheck` script runs `next typegen && tsc --noEmit`. The lint script runs ESLint
directly and the test script runs the Vitest unit and integration suites and Playwright end-to-end
suite. Record the revision and result of each check.
[Next.js CLI](https://nextjs.org/docs/app/api-reference/cli/next#next-typegen-options) ·
[Supabase CLI local development](https://supabase.com/docs/guides/local-development/cli/getting-started)

## Acceptance runs and expected outcomes

| Criteria | Run | Expected result and evidence |
| --- | --- | --- |
| SC-001, FR-001–FR-004 | With a delayed fixture, run 20 successful submissions across supported browsers, covering typed and quickstart input. Measure from activation to observable prompt and waiting state. Force provider failure and interrupt a stream, then retry. Scroll up while a reply arrives. | The prompt and waiting state precede the reply in every sample and at least 19 of 20 samples meet 250 ms. A retry keeps the original prompt, interrupted output never becomes a completed version, and Jump to bottom restores follow mode. Record sample timings and recovery results. |
| SC-002, FR-005–FR-008 | Load distinct code and reply fixtures. Copy full text and a fenced block and paste each into a text field. Vote, regenerate the latest and then an earlier reply, add a continuation, switch versions, and fail another regeneration. | Copied text and whitespace match their fixtures. Votes, code, and follow-ups follow their versions. A failed regeneration preserves the previously selected branch. Capture fixture results in the automated suite. |
| SC-003, FR-009–FR-013 | Use two independent accounts and guest tabs. Try a cancelled and confirmed exit, a failed sign-in, same-tab sign-up with emailed code while a reply is pending, later sign-in, an interrupted import and a replay. Visit one account's known chat ID as the other account. | In-app cancellation keeps the chat. A new guest session has no prior history. Sync inserts one chat per ID, preserves newer account edits on replay, and retains unsynced guest data on failure. A late guest reply cannot change the imported or account state. The second account sees none of the first account's data. With separate identities, check the private route, denied direct table writes, and permitted caller-scoped database functions. |
| SC-004, FR-016–FR-018 | Run the [Figma matrix](spec.md#figma-state-acceptance-criteria) at 375, 768 and 1440 px. Automate representative flows in Playwright Chromium, Firefox and WebKit. Repeat critical chat, history, auth and clipboard flows in real Chrome, Firefox and Safari. | Each in-scope design row passes across the required widths and supported browsers. Save evidence for styled states, keyboard and screen reader runs, contrast, focus, announcements, reflow and reduced motion. Log no unresolved A or AA failures. |
| SC-005 | Give five first-time participants the same task, “start a chat, find the answer, and copy it”. Use a fresh session and a working reply fixture. Record first-attempt success without help. | At least four participants finish on their first attempt without help. Record anonymous results. |
| SC-006, FR-014–FR-015, optional | If key-required mode is approved and built, exercise missing, invalid, accepted, and temporarily unavailable key validation with typed and quickstart prompts and signed-in settings. Repeat with the requirement off. | A valid key resumes a pending guest request once, saved account keys stay concealed, and either user mode can chat without a personal key when the requirement is off. |
| SC-007, FR-019–FR-021 | At 375, 768 and 1440 px, open a long-titled chat’s deletion dialog. Cancel by button and Escape, delete another chat with a draft open, then delete the open chat. Test sign-in after guest deletion, failed saved deletion and retry, stale reads, and an account attempting to delete another account’s chat. | Confirmation wraps and restores focus on cancellation. Success removes the target, preserves other drafts and history order, and returns to welcome for the deleted open chat. Focus and status follow each result. Pending deletion submits once. Failed deletion can be retried. Deleted chats stay out of guest import and saved history after reload. A foreign account cannot remove the owner’s chat. |

### Manual accessibility and live provider smoke checks

- Navigate from new chat through reply copy and regeneration using only the keyboard.
  Exercise drawer and dialog focus, Escape and focus return, visible focus, and the absence of
  unreachable actions at 400% zoom or a 320 CSS-pixel reflow viewport.
- With VoiceOver on Safari and an available second screen reader/browser pairing, verify
  status announcements and accessible names for icons, fields, votes, and version controls.
  Confirm the reduced-motion variant still conveys loading and receives an intelligible reply.
  Record manual evidence alongside automated axe results.
- In actual Safari and Firefox, copy and paste on a secure context via each Copy control.
  Check the toast and retained Copy control when clipboard permission or access fails.
- In a development environment with a live key, send a short harmless prompt and verify
  a complete streamed response and an account chat that reopens. Use fixtures for error
  conditions and repeatable success metrics.

[Playwright browsers](https://playwright.dev/docs/browsers) ·
[WCAG 2.2](https://www.w3.org/TR/WCAG22/)
