# Data Model — Chat AI Application

## Account and sessions

Supabase Auth owns account identity, email verification, password credentials and session
expiry. The application uses the verified account UUID for access decisions. Account settings
can display the verified identity with the shared signed-in navigation and sign-out control.
Personal key settings are available only if the optional feature is selected.

A guest session is the lifetime of the mounted chat document. It has its own chat graphs,
drafts, selected chat, guest import status and transient UI state. Guest graphs are never
written to app persistence until explicit sign-in or sign-up succeeds. Auth forms and
confirmation run inside this document. A full reload or completed exit clears the guest
state. After switching accounts or signing out, clear prior private state and stale requests.

## Stored account chat

| Column | Type and rules |
| --- | --- |
| `owner_id` | Auth account UUID, part of the primary key. The server derives it from the authenticated session. |
| `chat_id` | Stable random UUID, part of the primary key. Guest import retains this ID so retries target the same owner-scoped row. |
| `title` | Display title inferred locally from the first valid prompt, single line with a bounded display label. Immutable once assigned in the baseline. |
| `created_at`, `updated_at` | Server timestamps. Use an index on owner, updated time descending, and chat ID as a stable tie-breaker. Changing chat content or active continuation updates the modified time. Opening a chat or voting leaves list order stable. |
| `revision` | Nonnegative integer advanced on writes. Used for conditional mutations and to reject stale writes. |
| `document` | Bounded JSON document with a declared schema version, root turn, turns, and reply versions. Validate when read and written. |
| `generation` | Current attempt or null, kept separate from reusable content. Tracks its request ID, operation, target turn and status while active. The document retains the latest terminal attempt per turn for retry handling. |

Use caller-scoped row-level security for reads and revoke direct table mutations from browser
roles. Narrowly granted authenticated write functions check the caller against existing and new
row ownership as applicable, enforce expected revision and active-attempt rules, and validate
the document envelope. The app validates the full graph and treats stored fields as untrusted
input. Composite ownership prevents a client-selected
ID from granting access to another account. Account summaries read metadata without transferring
the whole document. Draft chat stubs live in the browser. Persist a signed-in chat when its
first prompt is accepted.

## Conversation document

| Entity | Fields and relationships |
| --- | --- |
| Chat document | `schemaVersion`, `rootTurnId`, turns, reply versions. The selected path starts at the root turn. |
| Turn / prompt | `id`, exact prompt text, source (typed or quickstart), creation time, ordered version IDs, selected version ID or null, latest attempt reference if any. A turn belongs to one chat. A non-root turn is reached through one parent reply version. |
| Reply version | `id`, parent turn ID, exact source text, created time, vote (up, down, none) and optional next turn ID. Each version belongs to one turn and can have its own continuation. |
| Code block | Derived from the reply's stored source. Keep the language tag and raw block value separate from highlighted presentation. Exact copy uses the raw value. |
| Generation attempt | `requestId`, `kind` (send, retry or regenerate), target turn ID, narrowly scoped start/expiry timestamps, and state. Partial response text is transient. A completed attempt refers to its committed reply version. |
| Guest import | Collection of stable guest chat IDs and transferable graphs. Use one transaction for a bounded batch, with insert-only behavior on conflicts. An acknowledged existing row is never overwritten by guest content. |

### Invariants

- Graph IDs are unique and all links stay within one chat. The root and all links are valid,
  each non-root turn has one incoming next-turn link, there are no cycles or orphans, and each
  selected version belongs to its turn. A turn with no successful reply cannot have a continuation.
- Prompt validation rejects blank drafts but preserves whitespace in valid input. Size and
  request limits surface visibly rather than quietly truncating a prompt. Transfer only valid
  graphs with bounded size, depth and counts. Preserve every completed version, vote and
  continuation when importing. Normalize interrupted attempts to retryable without saving
  any partial text. Generate account-owned metadata on the server.
- Build model context by following the selected path through the target prompt. For regeneration,
  stop there and exclude the target reply and all descendants. Failed and pending text never
  enters model context. Derived title generation uses no additional provider request.
- While an attempt is in progress for a chat, other mutations of that graph wait or return
  conflict. The signed-in server starts the attempt with a revision check, then finalizes only
  if the request ID and expected active revision still match. Expired or disconnected attempts
  become retryable. An older result can never overwrite a newer attempt.
- Authentication, account writes and scopes are independent of client-supplied owner IDs.
  Guest generation leaves no durable application record. If the optional credential feature is
  approved, personal keys get their own lifetime and secret storage design and are excluded
  from chat graphs, guest migration payloads and telemetry.

## State transitions

| Action | Result |
| --- | --- |
| Open new chat → first send | Browser shows the untitled draft as Ongoing prompt. On acceptance, create the root turn, assign the inferred title, and enter waiting. |
| Add follow-up | Append a turn through the currently selected reply version's next-turn link. Start waiting for its first version. |
| Provider sends usable text | Stream provisional output while keeping the original graph until a final reply can be committed. |
| First reply completes | Append and select the version under the prompt. The prompt becomes eligible for follow-up. |
| Regenerate completes | Append and select a sibling with no continuation. Keep the former sibling and all of its descendants. |
| Initial request fails | Keep the submitted turn and expose its retryable state. Retry targets that turn instead of adding a duplicate prompt. |
| Regeneration fails | Keep the previously selected version, vote and continuation. Retrying the failed operation keeps its target. |
| Switch version | Select the requested sibling and follow its existing path. No content is copied or discarded. |
| Sign in or confirm sign-up as a guest | Settle or cancel in-flight guest requests before taking the snapshot, and discard late guest events. Bind the transfer to the newly verified account. Keep the snapshot until success. Retry against that account only. |
| Import exists or commits | Acknowledge each chat ID, clear the transferred guest snapshot, and refresh private history. A replay leaves newer account edits intact. |
