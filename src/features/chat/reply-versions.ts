import { chatDocumentSchema, type ChatDocument, type ReplyVersion } from './document';
import { selectedPath } from './guest-session';

export function selectVersion(doc: ChatDocument, turnId: string, replyId: string) {
  const turn = doc.turns[turnId];
  if (!turn?.versionIds.includes(replyId) || !selectedPath(doc).some(item => item.turn.id === turnId)) {
    throw new Error('Reply version is unavailable');
  }
  return chatDocumentSchema.parse({
    ...doc, turns: { ...doc.turns, [turnId]: { ...turn, selectedVersionId: replyId } },
  });
}

export function setVote(doc: ChatDocument, replyId: string, vote: ReplyVersion['vote']) {
  const reply = doc.replies[replyId];
  if (!reply || !selectedPath(doc).some(item => item.reply?.id === replyId)) throw new Error('Reply is unavailable');
  return { ...doc, replies: { ...doc.replies, [replyId]: { ...reply, vote } } };
}
