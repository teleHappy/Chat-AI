import { expect, it } from 'vitest';
import { prepareImport } from '@/lib/server/guest-import';
import { appendTurn, emptyDocument, startAttempt } from '@/features/chat/document';

const id = '10000000-0000-4000-8000-000000000001';
const turn = '10000000-0000-4000-8000-000000000002';
const attempt = '10000000-0000-4000-8000-000000000003';
const now = '2026-12-15T12:00:00.000Z';

it('clears pending state, infers server metadata and rejects malformed input', () => {
  const document = startAttempt(appendTurn(emptyDocument(),
    { id: turn, source: 'typed', text: '  Example   title ', createdAt: now }), turn, attempt, 'send', now);
  expect(prepareImport({ chats: [{ chatId: id, document }] })[0]).toMatchObject({
    chat_id: id, title: 'Example title', document: { turns: { [turn]: { latestAttempt: { state: 'failed' } } } },
  });
  expect(() => prepareImport({ chats: [{ chatId: id, document: { ...document, rootTurnId: id } }] })).toThrow();
});
