# Implementation Validation — Chat AI

## Automated checks

| Check | Result |
| --- | --- |
| `npm run typecheck` | Passed with Node 24. |
| `npm run lint` | Passed. |
| `npm test` | Passed 14 Vitest and 51 Playwright cases. A follow-up run of the added stale-history test passed on all three engines, bringing verified browser cases to 54. |
| `npm run build` | Passed. The app root and private API routes are server-rendered on demand. |

Validation used the working tree based on `main` because the implementation has not been
committed. The fixture suite exercised browser flows in Chromium, Firefox, and WebKit.
I also opened the layouts in installed Chrome at 1440, 768, and 375 px and verified the mobile
drawer and native copying of a highlighted Python block. The implementation's welcome,
drawer and code states were visually inspected in Chrome. The broader Figma comparison and
manual screen reader checks still require separate review.

## Acceptance status

| Criterion | Evidence and remaining work |
| --- | --- |
| SC-001 — Prompt responsiveness | The fixture run passed all 20 timings. See [validation metrics](validation-metrics.md). |
| SC-002 — Reply versions and code copying | Automated branch, vote, regeneration failure and continuation checks passed. The browser tests verified distinct whole-reply and code copy, plus recovery from clipboard failure. Native code copy passed in installed Chrome. |
| SC-003 — Guest and account history | Browser fixture scenarios and embedded Postgres checks passed, including cancellation, failed sign-in, confirmation, migration retry, stale history requests, denied cross-account reads, and denied out-of-contract table writes. Live Supabase verification remains open. |
| SC-004 — Browser, Figma, and accessibility | Automated responsive and axe checks passed at the reference widths and the accessibility pass exercised a 320 px viewport, keyboard navigation and reduced motion. Installed Chrome smoke passed. Stock Firefox and Safari smoke, the full frame-by-frame comparison and manual assistive technology testing remain open. |
| SC-005 — First-attempt usability | Five first-time participants are still needed. See [validation metrics](validation-metrics.md). |
| SC-006 — Personal API key mode | Outside the approved baseline. The optional phase in the task list remains available for a separate decision. |

The release validation tasks remain open for the work above and the [operational checks](validation-operations.md).

## Sidebar deletion validation

| Check | Result |
| --- | --- |
| `npm run typecheck` | Passed with Node 24. |
| `npm run lint` | Passed. |
| `npm test` | Passed 15 Vitest and 72 Playwright cases. |
| `npm run build` | Passed. |
| `git diff --check` | Passed. |

The [sidebar deletion scenarios](quickstart.md#acceptance-runs-and-expected-outcomes) passed in
Playwright Chromium, Firefox, and WebKit at 375, 768, and 1440 px. Browser coverage included the
visible delete controls, long-title reflow, keyboard activation, Escape and Cancel, focus after
cancellation and success, status and error messages, reduced motion, and axe checks on the
confirmation. It also covered draft preservation, guest import after deletion, failure and retry,
and late reply, detail, and history-page responses. Manual screen reader checks remain open.

Embedded Postgres verified ownership, request replay, and rejection of stale writes. Migration
`0002_delete_chats.sql` was applied to the local Supabase stack. With two disposable verified
accounts, the real app routes confirmed that cross-account and cross-origin deletion requests were
rejected, the owner could delete and retry, and the deleted chat stayed unavailable in detail and
history after signing out and signing back in.
