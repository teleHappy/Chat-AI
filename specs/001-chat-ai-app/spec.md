# Feature Specification: Chat AI Application

**Feature Branch**: Current checkout on `main`

**Created**: 2026-12-15

**Status**: Draft

**Input**: Project brief for a responsive AI chat experience with guest and signed-in use,
response controls, formatted code, chat history, and optional OpenAI key management.
The sidebar also lets users delete a past chat.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Start a chat and receive a reply (Priority P1)

As a visitor, I want to start a conversation immediately so I can get an answer without creating an account.

**Why this priority**: Sending a prompt and receiving a reply is the core experience.

**Independent Test**: In a fresh guest session, submit a quickstart prompt, send a typed follow-up,
and exercise delayed and failed replies using controlled chat service responses.

**Acceptance Scenarios**:

1. **Given** a new chat, **when** it opens, **then** a welcome screen shows example prompts,
   and Submit stays disabled for empty or whitespace-only input. A nonblank draft enables Submit.
   Selecting a quickstart submits its prompt through the same flow as a typed prompt. (FR-001)
2. **Given** a valid prompt, **when** it is submitted and the service is delayed, **then** the
   user's message appears immediately, a “...” indicator stays visible while waiting, and the
   reply appears progressively once it starts arriving. (FR-002)
3. **Given** a submitted prompt, **when** the service fails, **then** the reply area displays
   “An error occurred. Please try again”, preserves the prompt, and lets the user retry. (FR-003)
4. **Given** a conversation longer than the viewport, **when** a new message appears while the
   user is at the bottom, **then** the view follows it smoothly. If the user scrolls up, reading
   position is preserved and “Jump to bottom” returns them to the latest message. (FR-004)

### User Story 2 - Use, rate, and regenerate responses (Priority P1)

As a chat user, I want to copy, rate, and regenerate replies so I can choose and reuse the
answer that helps me.

**Why this priority**: Reply actions let users improve and reuse the results of the conversation.

**Independent Test**: Open a conversation containing prose and code, rate and copy a reply,
then regenerate its latest and earlier replies using distinguishable response variants.

**Acceptance Scenarios**:

1. **Given** a completed reply, **when** the user copies it or selects an upvote or downvote,
   **then** the full reply reaches the clipboard or the selected vote is reflected for that reply.
   Selecting the opposite vote replaces the current vote. (FR-005)
2. **Given** a reply containing a language-tagged code sample, **when** it is displayed and the
   block's Copy control is activated once, **then** syntax is highlighted and pasting yields
   only the block's code with its indentation and line breaks intact. (FR-006)
3. **Given** an existing reply, **when** regeneration succeeds, **then** the new version is
   selected, the user is invited to rate it, and controls allow navigation to the previous or
   newer version. Votes are associated with the selected version. (FR-007)
4. **Given** a reply followed by later messages, **when** the user regenerates that earlier reply,
   **then** the new version shows the conversation through that reply and hides the original
   continuation. Switching back restores the original reply and continuation in order. Switching
   again to the new version restores its own continuation, including any follow-up messages.
   (FR-008)

### User Story 3 - Find chats and keep them with an account (Priority P2)

As a guest or returning user, I want to find recent conversations and save them by signing in.

**Why this priority**: Session history supports ongoing work, and account history makes it possible
to resume that work later.

**Independent Test**: Start two guest chats, verify sidebar behavior, cancel an exit attempt,
create or sign in to an account, and reopen the migrated chats in a later session.

**Acceptance Scenarios**:

1. **Given** prior chats and a new untitled chat, **when** the sidebar is shown, **then** the
   active untitled chat appears first as “Ongoing prompt” and existing chats appear below it
   from most recently modified to oldest. After the first prompt, the new chat receives an
   inferred title and appears in the dated list. Selecting a chip opens its chat and marks it
   selected. (FR-009, FR-010)
2. **Given** a chat that takes time to open, **when** the user selects it, **then** an animated
   loading indicator appears during retrieval and is replaced by the conversation or an error.
   (FR-010)
3. **Given** unsaved guest chats, **when** the user views the sidebar or tries to leave,
   **then** a sidebar card offers sign-in and a leave confirmation warns that guest history
   will be lost. Cancelling keeps the chats. Completing the exit and starting another guest
   session leaves the prior chats unavailable. (FR-011)
4. **Given** unsaved guest chats, **when** the user successfully signs up or signs in,
   **then** those chats become available in that account alongside existing history, with one
   copy per guest chat. The user can open account settings and reopen those chats after
   returning in a later signed-in session. A different account cannot see them. (FR-012, FR-013)

### User Story 4 - Use a personal OpenAI key when required (Priority P3, optional)

As a visitor to a deployment that requires a personal OpenAI key, I want to provide and
validate my key so I can use chat.

**Why this priority**: The challenge allows deployments to require personal keys to control
who pays for responses.

**Independent Test**: With the key requirement enabled, try a typed prompt and a quickstart
as a guest without a key. Test an invalid key, a valid key, cancellation, and the signed-in
setting. Repeat prompt submission with the requirement disabled.

**Acceptance Scenarios**:

1. **Given** a key-required deployment and a guest without a valid key, **when** the guest
   submits a typed or quickstart prompt, **then** a key modal opens before any AI request.
   “Get your API key…” opens OpenAI's key-management page. Cancelling leaves the prompt
   available to retry. (FR-014)
2. **Given** the key modal, **when** OpenAI rejects the key, **then** the modal displays
   “Invalid API key. Check that it is still valid”. When OpenAI accepts it, the pending
   prompt is submitted once. (FR-015)
3. **Given** the key requirement is enabled, **when** a signed-in user opens account settings,
   **then** the OpenAI API key tab treats the field as required and accepts only a validated
   key. A subsequent chat uses the saved key without displaying its full value. In a
   deployment with the requirement disabled, either user type can chat without a key.
   (FR-014, FR-015)
4. **Given** a signed-in user without a valid key in key-required mode, **when** they
   try to send a prompt, **then** they are directed to the OpenAI API key setting before
   a chat request is sent. (FR-014)

### User Story 5 - Use chat across screen sizes and interaction modes (Priority P1)

As a user on a phone, tablet, or desktop, I want to navigate and chat using my preferred
browser and input method.

**Why this priority**: The same core chat tasks must be available across supported screens
and accessible interaction modes.

**Independent Test**: Use the supplied Figma frames as a visual reference and exercise
chat, navigation, inputs, and failures at mobile, tablet, and desktop sizes. Repeat the
critical flows in Chrome, Firefox, and Safari and verify accessibility across UI states.

**Acceptance Scenarios**:

1. **Given** the supplied design frames, **when** matching viewports are compared,
   **then** the visible elements, typography, colors, spacing, and dimensions match the
   references. Narrow views stack content and use smaller text than wide views, which
   arrange sidebar and chat horizontally. On mobile and tablet, tapping the hamburger
   button reveals the navigation. (FR-016)
2. **Given** the applicable UI controls, **when** a user hovers, focuses, fills, selects,
   disables, or triggers a validation error, **then** the matching visual state is shown.
   Errors without an associated field or reply area are communicated via a toast. (FR-017)
3. **Given** the supported browsers and keyboard or assistive technology navigation,
   **when** users perform critical flows, **then** each flow is operable, focus and status
   are perceivable, reduced-motion preferences are respected, and affected interfaces
   pass applicable WCAG 2.2 AA checks. (FR-018)

### User Story 6 - Delete a past chat from the sidebar (Priority P2)

As a guest or signed-in user, I want to delete a past chat from the sidebar so I can
remove conversations I no longer need.

**Independent Test** — Start with two named chats. Cancel deletion of one, then confirm
it. Delete the remaining chat while it is open. Repeat with guest and account history.

**Acceptance Scenarios**

1. **Given** a named chat in the sidebar, **when** the user invokes its Delete chat action,
   **then** a confirmation identifies the title and explains that deletion is permanent.
   Cancelling or pressing Escape keeps the chat, sidebar order, and current conversation
   intact and returns focus to the control that opened the confirmation. (FR-019, FR-018)
2. **Given** the user confirms deletion of a chat other than the one they are viewing,
   **when** deletion succeeds, **then** only the target disappears and the open chat and its
   draft stay in place. If the target was open, the app shows the new-chat welcome screen.
   In both cases, the app announces success and moves focus to a remaining chat action or
   Start new chat when no history remains. (FR-020, FR-018)
3. **Given** the user deletes a guest chat, **when** they later sign in, **then** the deleted
   chat is absent from imported history. **Given** the user deletes a saved chat, **when**
   they reload, sign back in, or try to reopen the chat from an earlier view, **then** the
   conversation remains unavailable. If a second account attempts to delete the owner's
   chat, the app rejects the attempt and the owner can still open it. (FR-020)
4. **Given** a confirmed deletion is pending, **when** the user activates Delete again,
   **then** only one deletion is submitted. If deletion fails, the dialog allows a retry
   and a toast announces the failure. The chat and its selection remain available.
   (FR-021, FR-017, FR-018)
5. **Given** a long chat title at 375, 768, or 1440 px, **when** the user navigates with
   keyboard, touch, or pointer as applicable, **then** the Delete chat action is reachable
   without hover, has an accessible name that identifies the target, and is usable from
   the drawer or persistent sidebar. The confirmation title and controls remain reachable
   without horizontal scrolling. (FR-019, FR-016, FR-018)

### Figma State Acceptance Criteria

Use the [Chat AI Figma design](https://www.figma.com/design/JoylRwCeD2LE2AitaV85RA/chat-ai-figma?node-id=2067-8158) and the matching local export as the design reference. The frame IDs below
refer to sections on the Design page. For each in-scope state, run the scenario at the reference
widths of 1440 px desktop, 768 px tablet, and 375 px mobile. Use the individual frame's height
for visual comparison. These widths are test fixtures. Verify between them that content reflows
without clipping actions or causing page-wide horizontal scrolling.

| Design section | Setup and action | Expected result |
| --- | --- | --- |
| Welcome state (`2067:6225`) | Start a new chat and select each quickstart in a fresh conversation. | The welcome message, Draft email, Write an Essay, Planning, and Assistant cards, and empty composer are visible. Desktop shows the four cards in one row beside persistent history navigation. Tablet and mobile show a two-column card grid beneath the compact header. Submit is disabled until the draft is nonblank, and each quickstart sends its example once. (FR-001, FR-016) |
| Guest state (`2067:5445`) | Open guest chat, start a conversation, and open the history navigation. | The sidebar shows Start new chat, session history, and the account reminder with Sign in and Create account. Desktop displays the sidebar alongside chat. On tablet and mobile, the hamburger opens a drawer over a dimmed chat view, and the drawer close control returns to the same conversation and draft. A confirmed account transition opens the signed-in sidebar and retains guest history under the account. (FR-009, FR-011–FR-013, FR-016) |
| Guest state - trying to leave (`2067:5444`) | Attempt an in-app exit with unsaved guest chats. Exercise Close, Sign in, Create account, and Leave anyway separately. | The “Save your chat history?” dialog overlays the chat and explains the loss. Closing returns to the same conversation. Sign in and Create account start their respective flows and preserve the guest chats for sync. Leave anyway exits, and the next guest session has no prior history. (FR-011–FR-013) |
| Past prompt state (`2067:6561`) | Select a past chat with multiple turns from the sidebar, including a chat with a long title. | The chosen chip becomes selected, its prompts and replies appear in order, and the composer supports a follow-up in that chat. Unselected chats remain in descending modification order. Long labels fit within their chips, and the full title remains available to assistive technology. (FR-002, FR-009, FR-010, FR-017, FR-018) |
| Long inputs state (`2067:7282`) | Paste a multiline draft longer than the expanded composer, move the caret through it, and submit. | The composer grows from its single-line state into the expanded state. Overflow can be reviewed inside the field, the full draft is submitted, and Submit stays visible. Desktop and tablet use the labelled Submit control, while mobile uses the send icon with an accessible Submit name. (FR-001, FR-002, FR-016–FR-018) |
| Scrolling state (`2067:9360`) | Scroll up in a long conversation, receive a later reply, and activate Jump to bottom. | The composer stays reachable and Jump to bottom appears above it without blocking the draft. The new reply preserves the reading position. Jump to bottom returns to the latest message and disappears once the user reaches it. (FR-004, FR-016, FR-018) |
| Code and regenerated state (`2067:8394`) | Open a reply with a Python block, copy the block and the full reply separately, regenerate the reply, and navigate both directions. | The block has a language label, syntax highlighting, and its own Copy code button. Long code stays within the code area. The two copy actions produce their respective text and preserve code whitespace. Reply actions stay reachable on narrow widths. The previous and next controls show the selected version and total, such as “2/2”, and are disabled at their respective boundaries. The new version invites a vote, and switching versions restores each one's code, vote, and continuation. (FR-005–FR-008, FR-016–FR-018) |
| Error state (`2067:7922`) | Force the reply service to fail after sending a prompt, then retry. | The prompt remains visible, the reply area shows “An error occurred. Please try again”, and the composer remains available. Retrying targets the same prompt. A separate failure without a field or reply surface uses a toast. (FR-003, FR-017, FR-018) |
| Loading state (`2067:8158`, linked section) | Open a saved chat and delay its retrieval, then complete it and repeat with a failure. | A conversation-area animation accompanies “Loading...” and “Fetching data, it may take a while”. Navigation remains available. Completion replaces the indicator with the selected chat, or ends the indicator and displays the history error. (FR-010, FR-017, FR-018) |
| Prototype - Animation for loading state (`2093:3518`) | Delay and then deliver a reply in an open conversation. Repeat with reduced motion enabled. | Three dots appear in the pending reply position while earlier turns remain visible. Incoming text replaces the dots and appears progressively. With reduced motion enabled, equivalent readable status and reply content remain available. (FR-002, FR-018) |
| API key state (`2073:11683`, optional) | In key-required mode, submit a typed or quickstart prompt as a guest without a key. Exercise Cancel, the OpenAI link, the FAQ, and Save. | The dialog opens over the chat with a key field, OpenAI link, and Cancel and Save controls. FAQ questions can be expanded and collapsed. Expanded content scrolls inside the dialog as needed, and the field and actions remain reachable at mobile width. Cancel returns to the pending prompt for retry, and an accepted key sends it once. (FR-014, FR-015, FR-016, FR-018) |
| API key error state (`2093:3031`, optional) | Save a key that OpenAI rejects, then edit it and save a valid one. | The dialog stays open, the field shows the error treatment and announces “Invalid API key. Check that it is still valid”, and the OpenAI link, FAQ, and actions remain reachable. A valid retry clears the error and resumes the pending prompt once. (FR-014, FR-015, FR-017, FR-018) |

Also verify the following states from the Style Guide (`11:15540`):

- Compare buttons and links in their normal, hover, keyboard focus, and disabled states.
  Check that response icon tooltips are available on hover and keyboard focus, and that
  touch users can reach every reply action without hovering. (FR-005, FR-017, FR-018)
- Compare composer and key field appearances in the default, filled, focused, disabled,
  empty error, filled error, and focused error states where applicable. Confirm the focused
  filled state remains distinct and field errors are associated with their inputs. (FR-017, FR-018)
- Compare the sidebar's guest and signed-in variants and normal and selected chips. Open
  the signed-in account menu and verify Settings opens account settings and Sign out returns
  to guest access without exposing account history. (FR-009–FR-013, FR-017)
- Check keyboard open and close behavior for the drawer and dialogs, focus return after
  dismissal, and access to content when optional key FAQ answers are expanded. (FR-011, FR-014, FR-016, FR-018)

### Edge Cases

- A service failure during regeneration leaves the previously selected reply and its
  continuation available. The user can retry without losing either.
- Unsupported or missing code language still yields a readable code block and exact clipboard
  text. Clipboard failure shows a toast and leaves the Copy control available.
- While a user is reading earlier messages, an incoming reply does not move the viewport.
  Jump to bottom and progress remain usable with reduced motion.
- Load failure ends the history loading state and shows a toast. A newer sidebar selection
  takes precedence over any late result from an earlier selection.
- After confirmed deletion succeeds, a late history load or reply completion cannot
  reopen or restore the deleted chat.
- Failed sign-in leaves guest chats intact. Retrying an interrupted history sync does not
  create duplicates, and saved account history remains associated with its owner.
- Unavailable key validation allows a retry and distinguishes a service failure from a
  rejected key. Cancelling prompts or navigating away does not submit a pending request.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: New chats MUST show a welcome screen with example prompts. Selecting an example
  MUST submit it through the prompt flow. Submit MUST be disabled for empty or whitespace-only drafts.
- **FR-002**: A submitted prompt MUST appear immediately, show “...” while awaiting a reply,
  and display the reply with a typing animation, subject to reduced-motion preferences.
- **FR-003**: A failed reply MUST display “An error occurred. Please try again” in the response
  area and allow retry for the same prompt.
- **FR-004**: Chat MUST scroll smoothly to keep the latest message visible when the user is at
  the bottom. Scrolling up MUST preserve reading position and reveal “Jump to bottom”.
- **FR-005**: Completed replies MUST provide full-response copy, upvote, and downvote.
  Each reply version MUST show at most one selected vote.
- **FR-006**: Code blocks MUST be readable, highlight supported languages, and provide one-click
  copy with the original text, indentation, and line breaks.
- **FR-007**: Regeneration MUST create a new reply version, invite feedback, and let users
  navigate between older and newer versions.
- **FR-008**: Regeneration of an earlier reply MUST hide later messages from its prior
  continuation. Switching versions MUST restore the continuation belonging to that version.
- **FR-009**: The sidebar MUST show chat chips in descending order of modification, pin the
  active untitled chat as “Ongoing prompt”, and show an inferred title after its first prompt.
- **FR-010**: Selecting a chat chip MUST mark it selected and open the corresponding history.
  History retrieval MUST show animated loading feedback, subject to reduced-motion preferences.
- **FR-011**: Guests MUST be able to chat with history available for the session only. The
  sidebar MUST offer sign-in to save chats. A guest with unsaved chats MUST receive a leave
  warning with a cancel option where the browser permits an exit confirmation.
- **FR-012**: Users MUST be able to sign up, sign in, open account settings, and reopen their
  own saved chats in later sessions. Account history MUST be private to its owner.
- **FR-013**: Successful sign-up or sign-in from a guest session MUST sync guest chats into
  the account alongside existing history without duplication.
- **FR-014 (optional)**: If personal OpenAI keys are required, a guest without a valid key
  MUST be prompted before sending a typed or quickstart request. The modal MUST link to
  OpenAI's key-management page. Signed-in users MUST have a required key field on a dedicated
  account settings tab. A signed-in user with no valid key MUST be directed to that setting
  before a chat request is sent.
- **FR-015 (optional)**: In key-required mode, OpenAI MUST validate the supplied key before use.
  Rejected keys MUST display “Invalid API key. Check that it is still valid”. A validated key
  MUST let a guest resume their pending prompt once, and signed-in users MUST be able to
  save their key for later use. Guest keys expire with the session, and a saved key's full
  value MUST remain concealed after entry.
- **FR-016**: The interface MUST follow the provided Figma references across mobile, tablet,
  and desktop, with responsive typography, stacked narrow layouts, side-by-side wider layouts,
  and a hamburger-triggered menu on mobile and tablet.
- **FR-017**: Links and buttons MUST show normal, hover, focus, and disabled states where
  applicable. Chips MUST show normal and selected states. Inputs MUST show normal, focused,
  filled, focused and filled, disabled, error, filled error, and focused error states.
  Non-field errors without a specific reply surface MUST use a toast.
- **FR-018**: Critical flows MUST work in Chrome, Firefox, and Safari. All UI states MUST conform
  to WCAG 2.2 AA. Verification MUST include relevant keyboard and assistive technology checks,
  semantic controls, necessary accessible names and status announcements, appropriate image
  alternatives, and reduced-motion behavior.
- **FR-019**: The sidebar MUST offer a Delete chat action for each named guest chat in the
  current session and each saved chat owned by the signed-in user. The untitled “Ongoing
  prompt” entry MUST omit the action. Deletion MUST require a dismissible confirmation
  that identifies the chat and explains that the action is permanent.
- **FR-020**: Confirmed deletion MUST remove the target chat, including its prompts,
  reply versions, continuations, and votes, from the user's history and prevent it from
  being reopened or imported after deletion. Deleting the open chat MUST show the new-chat
  welcome screen. Deleting another chat MUST preserve the open conversation, its draft,
  and the relative order of remaining history. The app MUST restrict deletion to chats
  belonging to the signed-in account or the current guest session.
- **FR-021**: Deletion MUST show a pending state and prevent duplicate submissions. A
  failure MUST preserve the chat and current selection, announce the error through a toast,
  and allow the user to retry.

### Key Entities *(include if feature involves data)*

- **Chat**: A guest-session or account-owned conversation with a title, modification date,
  and an ordered history of prompts and responses.
- **Prompt**: A user's submitted query, entered directly or selected from an example.
- **Reply version**: The original or a regenerated answer, with an optional vote, any code
  blocks, and its own continuation.
- **Guest session**: Temporary access with its own chat history and, when enabled, temporary
  key state.
- **Account**: A signed-in user's identity, saved chats, and account settings.
- **Personal key**: An optional OpenAI credential with a validation state and guest-session
  or account ownership.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In 20 successful scripted submissions across the supported browsers, including
  typed and quickstart prompts, every submitted message and waiting indicator appears before
  the reply begins, and at least 95% appear within 250 ms of submission on the test devices.
- **SC-002**: Every fixture in a test set covering latest-reply regeneration, earlier-reply
  regeneration, failed regeneration, and code copying preserves the expected continuation
  or exact clipboard text.
- **SC-003**: All guest-session and account scenarios pass, including confirmed exit, cancelled
  exit, failed sign-in, migration retry, later account access, and cross-account isolation.
- **SC-004**: Critical chat and navigation flows pass on Chrome, Firefox, and Safari across
  the mobile, tablet, and desktop test matrix. Every in-scope row in Figma State Acceptance
  Criteria passes at all three reference widths, visual review passes against the corresponding
  frames, and accessibility review records zero unresolved WCAG 2.2 A or AA failures across
  the verified interfaces.
- **SC-005**: At least 4 of 5 first-time participants complete “start a chat, find the answer,
  and copy it” on their first attempt without help.
- **SC-006 (optional)**: If key-required mode ships, all key-modal and settings scenarios pass
  for missing, invalid, and valid keys, and disabling the requirement allows both user types
  to submit prompts without supplying a key.
- **SC-007**: Every case in the sidebar deletion test matrix passes, including cancellation,
  current and other chat deletion, failure and retry, account persistence and ownership,
  and guest sign-in after deletion. The responsive deletion scenario passes at 375, 768,
  and 1440 px in the supported browsers.

## Assumptions

- The baseline includes sign-up, sign-in, and account settings per the detailed requirements.
  The brief permits placeholders for a narrower delivery, but this specification treats that
  as a scope change. Signed-in and guest chat use are both in scope.
- Requiring and managing personal OpenAI keys is optional and disabled in the baseline.
  If selected, the validation, modal, and settings requirements apply as one scope addition.
- Chat depends on access to a working AI service. Controlled success, delay, and failure
  responses may be used to verify user-facing states independently of provider latency.
- The repository-root `chat-ai-figma.fig` is the design reference for FR-016 and SC-004.
  The state inventory was verified from the export, including the requested link's Loading
  state node. The current live revision was unavailable for comparison. Git ignores `*.fig`,
  so reviewers in another checkout can use the linked design or request the same export.
- For an in-app exit, use the designed guest warning. For tab close or reload, use the
  browser's confirmation when available. Unsaved guest chats expire when the session ends.
- Chat titles are inferred from first-prompt content. A conversation's modification date
  reflects a change to its content or selected continuation. Opening it does not reorder it.
- Sidebar deletion applies to one named conversation at a time. The scope includes guest
  session chats and saved account chats.
- Performance optimization is a stretch goal. If selected, measure cold-open time to a usable
  prompt composer against the pre-optimization baseline using the same device and network
  profile. WCAG 2.2 AA conformance is required by the constitution.
- Critical automated acceptance coverage MUST include sending and failure recovery, reply
  version restoration, clipboard fidelity, guest exit, and account history migration and
  isolation. Sidebar deletion coverage MUST include confirmation and cancellation, deletion
  of the open chat, failure recovery, account ownership, and guest sync after deletion.
  Feature completion follows the constitution's review and verification gates.

### Design and Brief Reconciliation

| Design difference or gap | Acceptance decision |
| --- | --- |
| Error state spells “occurred” with one r and adds a final period. | Use the exact brief copy in FR-003 and the design's inline response placement and treatment. |
| The optional key dialog says the key is stored locally in the browser, and its link wording varies by frame. | Use copy consistent with the existing guest-session lifetime and signed-in key setting in FR-014 and FR-015. Use the brief's “Get your API key…” wording and OpenAI destination. |
| The guest reminder mentions sharing chats, and sample replies show images. | Keep the reminder focused on signing in and saving chats. Treat example images as layout samples. Chat sharing and image generation are outside the feature scope. |
| The frames show account entry points and the account menu. They do not supply dedicated sign-up, sign-in, or settings screens. | Keep FR-012 and FR-013 in the baseline. Use the shared styles for those flows and review their UI against the written criteria. |
| The regenerated frame shows one version-navigation snapshot. | Verify feedback, variant switching in both directions, and restoration of each continuation with FR-005, FR-007, and FR-008. |
| The brief describes vertical stacking on narrow screens generally. The mobile and tablet welcome frames retain a two-column grid inside the stacked chat shell. | Match the reference shell and card grid at the shown widths, keeping prompts and controls usable if narrower content needs further reflow. |
| Sidebar deletion extends the original brief and the documented Figma states. | Use the shared sidebar and dialog styles. Verify the deletion flow against User Story 6 at the three reference widths. |
