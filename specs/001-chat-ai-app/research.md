# Phase 0 Research — Chat AI Application

## D1. Application stack and development runtime

**Decision** — Use one Next.js 16 App Router application with React 19, strict TypeScript,
plain CSS and native HTML controls. Use Node.js 24 LTS and npm. Pin compatible patched versions
and commit the lockfile during implementation. Co-locate the browser shell and same-origin
server routes. Start from the existing challenge scaffold and carry forward applicable assets
and attribution. Use Vitest for domain and boundary tests, Playwright for browser flows,
and axe checks alongside manual accessibility review.

**Rationale** — The starter is a static placeholder. Chat needs a server-side provider
boundary, authenticated mutations, and a browser stateful streaming interface. One project
shares validated types and development commands across those boundaries. The checkout has
Node 24 installed under nvm, while the current shell selects Node 18.
[Next.js installation](https://nextjs.org/docs/app/getting-started/installation) ·
[Next.js support policy](https://nextjs.org/support-policy) ·
[Node.js releases](https://nodejs.org/en/about/previous-releases) ·
[Vitest guide](https://vitest.dev/guide/)

**Alternatives considered** — Static JavaScript could deliver the visuals and guest rendering,
but still needs a private server for generation and account data. Vite with a separate API would
split development and deployment. A component library or global state package adds little value
with the supplied design and one chat shell.

## D2. Account and guest lifecycle

**Decision** — Use Supabase Auth email/password with an emailed signup confirmation code.
Complete sign-in, confirmation and guest migration in the same app document so guest history
can remain in memory. Verify account identity in server routes and use the caller's scoped
Supabase session for queries. The browser keeps the guest graph and pending authentication
intent in memory and clears migrated data after successful acknowledgement. Before taking
the transfer snapshot, settle or cancel in-flight guest requests. Ignore any guest result
that arrives after the snapshot and bind each failed import retry to the verified account.

**Rationale** — Auth and Postgres come from one service. Entering the code in the app avoids
a navigation away from the guest state. Auth refresh and an in-app route transition preserve
the mounted chat shell. An interrupted transfer can be retried in that document, while a reload
or close ends the guest session. Configure a confirmation template and production email sender
in the selected environment. For development, use a disposable local Supabase stack with a
test inbox, or an isolated hosted project with a supported email setup.
[Supabase server-side Auth](https://supabase.com/docs/guides/auth/server-side/creating-a-client?framework=nextjs&queryGroups=framework) ·
[Email confirmation templates](https://supabase.com/docs/guides/auth/auth-email-templates) ·
[Supabase CLI local development](https://supabase.com/docs/guides/local-development/cli/getting-started)

**Alternatives considered** — Email-link and OAuth flows commonly navigate away from the
current document. Browser persistence helps survive navigation but changes the specified
guest lifetime and complicates cleanup. A custom identity store introduces password and
session handling already provided by Supabase.

## D3. Private chat persistence and reply versions

**Decision** — Store one account-owned Postgres row per chat, with searchable ownership and
modified-time columns plus a versioned JSON graph. Model a prompt as a turn with zero or more
reply versions. Each reply version may reference its own next turn. Store the selected version
per turn. Use row-level security for reads and narrowly granted authenticated database
functions for writes. Enforce caller ownership, expected revision, active attempt and the
document envelope at the database boundary, with insert-only guest imports keyed by account
and stable guest chat ID. Grant no direct table mutations to browser roles.

**Rationale** — The product reads and updates a conversation as a unit. One row can atomically
preserve parallel continuations, votes, and selected versions with few queries. Guest and
account paths can use the same validation and graph rules. Every write is restricted to
the authenticated caller, and app routes validate full documents, return explicit conflicts,
and avoid using a service-role key. Generated database types describe the row envelope.
[Supabase row-level security](https://supabase.com/docs/guides/database/postgres/row-level-security) ·
[Supabase Data API security](https://supabase.com/docs/guides/api/securing-your-api) ·
[Supabase TypeScript types](https://supabase.com/docs/guides/api/rest/generating-types)

**Alternatives considered** — A linear transcript would lose continuations when users
regenerate earlier responses. Separate relational tables for every prompt and version
would allow finer queries but require multi-row transactions and more joins. Event sourcing
adds replay and schema evolution overhead for a small bounded project.

## D4. AI streaming, errors, and operating limits

**Decision** — Use the server-side OpenAI SDK with the Responses API and text streaming.
The app sends the selected conversation path with each prompt, sets `store: false`, and uses
an environment-selected text model. The first prompt supplies a local short inferred title.
The app stream translates provider events to its own typed events. Mark a response complete
only after explicit provider completion with usable text and, for an account, a successful
state commit. Apply configurable input, output, context, duration and concurrency limits.
Use a shared request rate limit for publicly exposed guest traffic and a restricted provider
project with monitored usage before public deployment. Avoid logging prompts, reply text,
tokens, or keys.

**Rationale** — Streaming supports FR-002 and keeps the initial paint independent of provider
latency. An app-owned context can follow the correct branch and distinguish first failures from
failed regeneration. The provider application-state setting is distinct from provider data
processing and any applicable retention. The built-in test responder will be explicitly
restricted to local or test runtimes and will cover delays, failures, partial disconnects,
and fenced code without paid calls.
[OpenAI streaming guide](https://developers.openai.com/api/docs/guides/streaming-responses) ·
[OpenAI conversation state](https://developers.openai.com/api/docs/guides/conversation-state) ·
[OpenAI data controls](https://developers.openai.com/api/docs/guides/your-data) ·
[OpenAI API key safety](https://help.openai.com/en/articles/5112595-best-practices-for-api-key-safety)

**Alternatives considered** — Waiting for the full answer delays useful output. Using
provider-stored conversation IDs complicates application branching and lifetime control.
WebSockets, agent tools, and a queue are unnecessary for a one-way text reply.

## D5. Reply rendering and accessible interaction

**Decision** — Render reply Markdown with raw HTML disabled, safe link handling, no embedded
remote media, and explicit fence-language highlighting through a small language allowlist.
Preserve the original code for clipboard writes directly from a user action. Use semantic
controls, native dialog and disclosure behavior where suitable, scoped status announcements,
and reduced-motion alternatives. Use browser automation at the Figma test widths, and
verify real Safari, Firefox and Chrome plus keyboard and assistive technology manually.

**Rationale** — Provider text is untrusted. Rendering and clipboard fidelity are separate
concerns. Real browser checks cover clipboard and accessibility behavior that a test engine
or an automated accessibility scan alone cannot verify.
[react-markdown security guidance](https://github.com/remarkjs/react-markdown#security) ·
[Clipboard API](https://developer.mozilla.org/en-US/docs/Web/API/Clipboard_API) ·
[WCAG 2.2](https://www.w3.org/TR/WCAG22/) ·
[WAI dialog pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) ·
[Playwright browser support](https://playwright.dev/docs/browsers)

**Alternatives considered** — Raw HTML broadens the content and network surface. Plain text
alone lacks the required formatted code. A full editor/highlighter increases bundle weight;
limit highlighting to common languages with a plain-text fallback.

## D6. Optional personal key scope

**Decision** — Plan the baseline with the deployment key. Keep FR-014, FR-015, and SC-006
as an optional follow-up. If selected, review key verification, server-side encryption and
rotation for account-owned credentials, session-only guest handling, and the prompt-resume
contract before starting that work.

**Rationale** — Key management adds a credentials lifecycle and separate security review to a
feature that already meets its baseline scope with a deployment-owned key.

**Alternatives considered** — Making key entry mandatory expands baseline scope. Persistent
browser storage changes guest credential lifetime and exposes a saved secret to client code.
