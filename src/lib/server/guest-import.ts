import 'server-only';
import { z } from 'zod';
import { chatDocumentSchema, clearPending, titleFrom } from '@/features/chat/document';

export const importSchema = z.object({ chats: z.array(z.object({ chatId: z.uuid(), document: chatDocumentSchema })).min(1).max(20) });

export function prepareImport(input: unknown) {
  return importSchema.parse(input).chats.map(({ chatId, document }) => {
    if (!document.rootTurnId) throw new Error('Empty conversation');
    return { chat_id: chatId, title: titleFrom(document.turns[document.rootTurnId].text), document: clearPending(document) };
  });
}
