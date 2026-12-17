# Chat UI Contract

Use the [Figma state criteria](../spec.md#figma-state-acceptance-criteria) as the test matrix
and the [design reconciliation](../spec.md#design-and-brief-reconciliation) to resolve differences
in wording and behavior. Test at the design widths of 375, 768 and 1440 px and between them.
The mobile/tablet drawer opens over chat and keeps content behind it inert during interaction.
Desktop shows persistent history. The welcome cards reflow without making the composer or
reply actions unreachable. Keyboard focus returns to the opener on dialog or drawer dismissal
when the opener is still visible.

| UI area | Behavior contract |
| --- | --- |
| Welcome and composer | Four specified cards and typed prompts use the same send action. Blank drafts disable Submit. It is labelled on larger layouts and has the same accessible name on mobile. Long drafts expand and then scroll inside the composer. Focus and selection remain usable. |
| Waiting, history loading and failure | Show three dots at a pending reply, and the separate history loading indicator when switching saved chats. Assign announcements to the current operation, including completion or failure. Announce meaningful transitions without announcing each token. A stale history response cannot replace a newer selection. Use field, reply, or toast errors according to the spec. |
| Transcript and scrolling | Track whether the reader is at the bottom. Follow the latest message only while at the bottom or after Jump to bottom. Keep the viewport steady if a reply arrives while the reader is viewing earlier messages. Under reduced motion, use immediate scroll and readable status/reply content without decorative animation. |
| Reply, code and actions | Keep provisional replies distinguishable from completed replies. Give all icon controls accessible names and make actions usable by keyboard and touch. Copy the full reply or the exact raw code block on activation, with recoverable failure feedback. A vote is per version, and version controls expose position and boundaries. |
| Guest and account | Keep guest prompts and history in the mounted shell while signing in, confirming an account, or importing. Settle or cancel active guest requests before taking the transfer snapshot and ignore guest events that arrive afterward. In-app exits with unsaved history use the guest warning. Register the native unload guard only while needed. A failed sign-in or import keeps unsaved conversations and allows retry. Clear old account state on sign-out. |
| Sidebar deletion | Give each named chat a labelled Delete chat button beside the chat button in both sidebar layouts. The confirmation names the chat and explains that deletion is permanent. Cancellation restores focus to the delete button. Success moves focus to a remaining chat or Start new chat and announces the result. Deleting the open chat returns to the welcome screen. Failure leaves the confirmation open with a retry action and an error toast. |
| Layout, focus and states | Compare normal, hover, focus, disabled, filled, selected, and error styles where applicable. Dialog content and actions remain reachable at mobile size and keyboard zoom/reflow. Maintain contrast, appropriate image alternatives, operability without a mouse, and understandable live feedback. |

In the optional key-required mode, test the modal, FAQ, inline invalid-key state, and settings
tab against FR-014 and FR-015. The baseline opens chat without a credential prompt. See
[research decision D6](../research.md#d6-optional-personal-key-scope).
