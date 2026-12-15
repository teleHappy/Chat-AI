import 'server-only';
import { appendTurn, clearPending, emptyDocument, finishAttempt, startAttempt, titleFrom } from '@/features/chat/document';
import { contextThrough, selectedPath } from '@/features/chat/guest-session';
import type { ReplyRequest } from '@/features/chat/reply-protocol';
import type { SignedIn } from '@/lib/auth/session';
import { dbError, readRow, writeChat } from './account-chats';
import { HttpError } from './http';

export async function claimGeneration(session: SignedIn, input: ReplyRequest) {
  const row = await readRow(session, input.chatId);
  const old = row?.document.replies[input.requestId];
  if (old?.turnId === input.turnId && row) {
    return { revision: row.revision, replay: { text: old.sourceText, replyId: old.id } };
  }
  if ((row && row.revision !== input.revision) || (!row && input.revision !== undefined)) throw dbError({ code: row ? '40001' : 'P0002' });
  if (row?.generation && Date.parse(row.generation.expiresAt) > Date.now()) throw dbError({ code: '40001' });

  let doc = row ? clearPending(row.document) : emptyDocument();
  const now = new Date().toISOString();
  const attempt = { requestId: input.requestId, targetTurnId: input.turnId, kind: input.kind };
  const current = selectedPath(doc).at(-1);
  let context;
  try {
    if (input.kind === 'send') {
      if (current?.reply?.id !== input.parentId || (current && !current.reply)) throw new Error('Invalid parent');
      doc = appendTurn(doc, { id: input.turnId, text: input.text, source: input.source, createdAt: now }, input.parentId);
    } else if (input.kind === 'retry') {
      const failed = doc.turns[input.turnId]?.latestAttempt;
      if (failed?.state !== 'failed' || failed.requestId !== input.failedRequestId || input.requestId === failed.requestId) {
        throw new Error('Invalid retry');
      }
    }
    context = contextThrough(doc, input.turnId);
    doc = startAttempt(doc, input.turnId, input.requestId, input.kind, now);
  } catch { throw new HttpError(400, 'invalid_turn', 'This prompt could not be sent. Check the conversation and try again.'); }
  const title = row?.title ?? (input.kind === 'send' ? titleFrom(input.text) : '');
  const claimed = await writeChat(session, input.chatId, 'claim', row?.revision ?? null, title, doc, attempt);
  async function finalize(text: string | null) {
    const document = finishAttempt(doc, input.turnId, input.requestId, new Date().toISOString(), text);
    return (await writeChat(session, input.chatId, 'finish', claimed.revision, title, document, attempt)).revision;
  }
  return { revision: claimed.revision, context, complete: (text: string) => finalize(text), fail: () => finalize(null) };
}
