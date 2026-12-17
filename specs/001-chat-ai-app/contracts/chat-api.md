# Chat API Contract

Same-origin JSON routes and a streamed generation response serve the Chat AI browser shell.
Request types, limits and errors are validated on both sides where relevant. Authenticated routes
resolve the account from the verified session. Reads use its row-level policies. For mutations,
invoke a narrowly granted database function that enforces caller ownership and checks the
expected revision, active attempt, and document envelope where applicable. Browser roles
cannot mutate the chat table directly. The app validates the full graph. Check
the request origin on browser mutations and keep private responses out of shared caches.
Responses contain safe app errors and never include provider secrets, raw provider errors or
credentials. Enforce size and rate limits independently of any client state.

## Routes

| Method and path | Caller and request | Success |
| --- | --- | --- |
| `POST /api/auth/signup` | Guest, email and password | Starts confirmation in the current document. |
| `POST /api/auth/confirm` | Guest, email and emailed confirmation code | Establishes the verified session. |
| `POST /api/auth/signin` | Guest, email and password | Establishes the verified session. |
| `POST /api/auth/signout` | Signed in | Clears the account session. |
| `GET /api/chats` | Signed in, optional opaque cursor | Owner's summaries ordered by modification time, with a stable cursor if more records remain. |
| `GET /api/chats/{chatId}` | Signed in | Current validated graph and revision. |
| `PATCH /api/chats/{chatId}` | Signed in, expected revision and one operation, either select a reply version on the active path or set its vote | Returns the updated graph and revision, or a conflict with an instruction to reload it. |
| `DELETE /api/chats/{chatId}` | Signed in, owned chat UUID | Returns `{"deleted":true}` for a deleted chat, including a retry. Unknown and other-account IDs return 404. |
| `POST /api/chats/import` | Signed in, bounded batch of guest chat IDs and validated transferable documents | Acknowledges each inserted or already-owned ID. A replay leaves existing rows intact. |
| `POST /api/replies` | Either user mode, request ID and operation. See below. | Returns a stream with accepted, delta, and terminal events. |

Auth success and sign-out responses update the same-origin session. The caller refreshes the
current account UI after mutation without unmounting the guest snapshot during transfer. Settle
or cancel in-flight guest requests before taking that snapshot, and discard late guest events.
A failed sign-in leaves guest state intact. An import retry stays bound to the verified account.
Provider confirmation and credential errors are presented
as safe field or form messages.

The deletion function removes the title and graph and reserves the owner-scoped chat ID against
late writes and import replays. Deleted records are excluded from account history and detail reads.

## Generation requests

The operation is one of:

- **Send** — New UUID for a chat's first turn or existing chat ID for a follow-up. Include
  the new turn ID, exact nonblank prompt, and prompt source. A follow-up identifies the selected
  parent reply version.
- **Retry** — Chat ID, existing turn ID and failed attempt reference. Use the previously
  accepted prompt, with a fresh request ID for the new attempt.
- **Regenerate** — Chat ID and an existing turn with a completed reply, plus a fresh request ID.
  The prior reply or continuation stays active until success.

Account requests include the expected revision for an existing chat. The server reads the
canonical graph, verifies ownership and active ancestry, claims the attempt before calling
OpenAI and applies generation only against its active revision. The first account send creates
the chat and root turn together. A duplicate account request while pending returns conflict.
A known completed request ID can return its existing final result without another provider call.
Use a new ID only for a deliberate retry or another generation.

Guest requests additionally include a bounded, ordered context of visible user and assistant
text appropriate to the operation, ending at the target prompt. The server validates it,
allows only those roles and uses no guest persistence. The browser holds a single active request
per guest chat and ignores obsolete results. Guest transport interruptions are user-retried,
with no promise of upstream exactly-once processing.

## App stream

The response uses UTF-8 server-sent event framing over a POST read through Fetch. Events carry
`requestId`. A first `accepted` event identifies the chat and turn, with the claim revision for
an account. Zero or more ordered `delta` events carry provisional text. Exactly one terminal
event closes a valid stream:

- `completed` carries the committed reply ID and exact source text, with the resulting
  graph revision for an account. For guests, the browser commits the completed result locally.
  A replay can send accepted then completed without deltas.
- `failed` carries a stable error code and retryability. A closed stream without a terminal
  event is interrupted. Before retrying an interrupted account request, reload the chat to
  reconcile a final commit or still-active attempt. Hold off on another call while that
  attempt is active and recover it when it expires.

An initial rejection uses a JSON error response with a stable code and safe message. Use
400 for invalid input, 401 for missing authentication where needed, 404 for absent or
inaccessible chats, 409 for conflicts, 413 for oversized payloads, 429 for traffic limits,
and 503 for temporary unavailability before a stream starts. A provider failure displays
the FR-003 copy in the reply area. Ownership errors do not disclose another account's data.

The baseline has no personal credential endpoint. Approval of FR-014 and FR-015 requires a
separate proposal for key verification and storage before extending this contract.
