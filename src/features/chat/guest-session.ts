import { clearPending, type ChatDocument, type ReplyVersion, type Turn } from './document';
import { contextSchema, replyEventSchema, safeErrorSchema, type ReplyEvent, type ReplyRequest } from './reply-protocol';

export type Chat = {
  id: string;
  title: string;
  updatedAt: string;
  document: ChatDocument;
  revision?: number;
};
export type ChatSummary = Pick<Chat, 'id' | 'title' | 'updatedAt'>;
export type Exchange = { turn: Turn; reply?: ReplyVersion };

export function selectedPath(doc: ChatDocument): Exchange[] {
  const exchanges: Exchange[] = [];
  let id = doc.rootTurnId;
  while (id) {
    const turn = doc.turns[id];
    const reply = turn.selectedVersionId ? doc.replies[turn.selectedVersionId] : undefined;
    exchanges.push({ turn, reply });
    id = reply?.nextTurnId ?? null;
  }
  return exchanges;
}

export function contextThrough(doc: ChatDocument, turnId: string) {
  const messages: { role: 'user' | 'assistant'; content: string }[] = [];
  for (const { turn, reply } of selectedPath(doc)) {
    messages.push({ role: 'user', content: turn.text });
    if (turn.id === turnId) return contextSchema.parse(messages);
    if (reply) messages.push({ role: 'assistant', content: reply.sourceText });
  }
  throw new Error('Turn is outside the selected branch');
}

export function prepareGuestImport(chats: Chat[]) {
  return chats.filter(chat => chat.document.rootTurnId).map(chat => ({
    chatId: chat.id, document: clearPending(chat.document),
  }));
}

export class RequestRejected extends Error {}

export async function sendReply(input: ReplyRequest, signal: AbortSignal, receive: (event: ReplyEvent) => void) {
  const response = await fetch('/api/replies', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input), signal,
  });
  if (!response.ok || !response.body) {
    const error = safeErrorSchema.safeParse(await response.json().catch(() => null));
    throw new RequestRejected(error.success ? error.data.message : 'Chat service is unavailable.');
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let terminal = false;
  try {
    while (!terminal) {
      const chunk = await reader.read();
      if (chunk.done) break;
      buffer += decoder.decode(chunk.value, { stream: true });
      let boundary = buffer.indexOf('\n\n');
      while (boundary >= 0 && !terminal) {
        const frame = buffer.slice(0, boundary);
        buffer = buffer.slice(boundary + 2);
        const value = replyEventSchema.parse(JSON.parse(frame.replace(/^data: /u, '')));
        if (value.requestId !== input.requestId) throw new Error('Unexpected reply');
        receive(value);
        terminal = value.type === 'completed' || value.type === 'failed';
        boundary = buffer.indexOf('\n\n');
      }
    }
  } finally {
    await reader.cancel().catch(() => undefined);
  }
  if (!terminal) throw new Error('Response interrupted');
}
