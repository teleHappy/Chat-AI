import { z } from 'zod';
import { ATTEMPT_MS, attemptSchema, type Operation } from './attempt';

export const PROMPT_LIMIT = 12_000;
export const REPLY_LIMIT = 48_000;
export const DOCUMENT_BYTES = 384_000;
const TURN_LIMIT = 250;
const VERSION_LIMIT = 500;
export const promptText = z.string().max(PROMPT_LIMIT).refine(text => !!text.trim(), 'Enter a prompt.');
export const promptSource = z.enum(['typed', 'quickstart']);
export const voteSchema = z.enum(['up', 'down', 'none']);

const turnSchema = z.object({
  id: z.uuid(), text: promptText, source: promptSource, createdAt: z.iso.datetime(),
  versionIds: z.array(z.uuid()).max(VERSION_LIMIT), selectedVersionId: z.uuid().nullable(),
  latestAttempt: attemptSchema.nullable(),
});
const replySchema = z.object({
  id: z.uuid(), turnId: z.uuid(), sourceText: z.string().min(1).max(REPLY_LIMIT),
  createdAt: z.iso.datetime(), vote: voteSchema, nextTurnId: z.uuid().nullable(),
});
const documentShape = z.object({
  schemaVersion: z.literal(1), rootTurnId: z.uuid().nullable(),
  turns: z.record(z.uuid(), turnSchema), replies: z.record(z.uuid(), replySchema),
});
export type ChatDocument = z.infer<typeof documentShape>;
export type Turn = z.infer<typeof turnSchema>;
export type ReplyVersion = z.infer<typeof replySchema>;

function validGraph(doc: ChatDocument) {
  const turnCount = Object.keys(doc.turns).length;
  const replyCount = Object.keys(doc.replies).length;
  if (turnCount > TURN_LIMIT || replyCount > VERSION_LIMIT ||
      new TextEncoder().encode(JSON.stringify(doc)).length > DOCUMENT_BYTES) return false;
  if (!doc.rootTurnId) return !turnCount && !replyCount;
  const turns = new Set<string>();
  const replies = new Set<string>();
  const stack = [doc.rootTurnId];
  while (stack.length) {
    const id = stack.pop()!;
    const turn = doc.turns[id];
    if (!turn || turn.id !== id || turns.has(id)) return false;
    turns.add(id);
    if (turn.versionIds.length
      ? !turn.selectedVersionId || !turn.versionIds.includes(turn.selectedVersionId)
      : !!turn.selectedVersionId) return false;
    const attempt = turn.latestAttempt;
    if (attempt && (attempt.targetTurnId !== id || attempt.expiresAt <= attempt.startedAt ||
      (attempt.state === 'completed'
        ? !attempt.replyId || !turn.versionIds.includes(attempt.replyId)
        : attempt.replyId !== null))) return false;
    for (const replyId of turn.versionIds) {
      const reply = doc.replies[replyId];
      if (!reply || reply.id !== replyId || reply.turnId !== id || replies.has(replyId)) return false;
      replies.add(replyId);
      if (reply.nextTurnId) stack.push(reply.nextTurnId);
    }
  }
  return turns.size === turnCount && replies.size === replyCount;
}

export const chatDocumentSchema = documentShape.refine(validGraph, 'Invalid or oversized conversation.');
export const emptyDocument = (): ChatDocument => ({ schemaVersion: 1, rootTurnId: null, turns: {}, replies: {} });

export function appendTurn(
  doc: ChatDocument, prompt: Pick<Turn, 'id' | 'text' | 'source' | 'createdAt'>, parentId?: string,
) {
  if (doc.turns[prompt.id]) throw new Error('Turn already exists');
  const parent = parentId ? doc.replies[parentId] : undefined;
  if (doc.rootTurnId ? !parent || parent.nextTurnId : !!parentId) throw new Error('Invalid continuation');
  return chatDocumentSchema.parse({
    ...doc,
    rootTurnId: doc.rootTurnId ?? prompt.id,
    turns: { ...doc.turns, [prompt.id]: { ...prompt, versionIds: [], selectedVersionId: null, latestAttempt: null } },
    replies: parent ? { ...doc.replies, [parent.id]: { ...parent, nextTurnId: prompt.id } } : doc.replies,
  });
}

export function startAttempt(doc: ChatDocument, turnId: string, requestId: string, kind: Operation, now: string) {
  const turn = doc.turns[turnId];
  if (!turn || (kind === 'regenerate' && !turn.selectedVersionId)) throw new Error('Invalid attempt');
  return chatDocumentSchema.parse({
    ...doc,
    turns: {
      ...doc.turns,
      [turnId]: { ...turn, latestAttempt: {
        requestId, kind, targetTurnId: turnId, startedAt: now,
        expiresAt: new Date(Date.parse(now) + ATTEMPT_MS).toISOString(), state: 'pending', replyId: null,
      } },
    },
  });
}

export function finishAttempt(doc: ChatDocument, turnId: string, requestId: string, now: string, text: string | null) {
  const turn = doc.turns[turnId];
  const attempt = turn?.latestAttempt;
  if (!attempt || attempt.requestId !== requestId || attempt.state !== 'pending') throw new Error('Obsolete attempt');
  const reply = text?.trim() ? { id: requestId, turnId, sourceText: text, createdAt: now, vote: 'none', nextTurnId: null } : null;
  return chatDocumentSchema.parse({
    ...doc,
    turns: { ...doc.turns, [turnId]: {
      ...turn,
      versionIds: reply ? [...turn.versionIds, reply.id] : turn.versionIds,
      selectedVersionId: reply?.id ?? turn.selectedVersionId,
      latestAttempt: { ...attempt, state: reply ? 'completed' : 'failed', replyId: reply?.id ?? null },
    } },
    replies: reply ? { ...doc.replies, [reply.id]: reply } : doc.replies,
  });
}

export function clearPending(doc: ChatDocument) {
  const turns = Object.fromEntries(Object.entries(doc.turns).map(([id, turn]) => [
    id, turn.latestAttempt?.state === 'pending'
      ? { ...turn, latestAttempt: { ...turn.latestAttempt, state: 'failed' as const } }
      : turn,
  ]));
  return { ...doc, turns };
}

export function titleFrom(text: string) {
  const line = text.trim().replace(/\s+/gu, ' ');
  return Array.from(line).length > 72 ? Array.from(line).slice(0, 71).join('') + '…' : line;
}
