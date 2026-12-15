import { z } from 'zod';
import { chatDocumentSchema, voteSchema } from './document';

export const accountSchema = z.object({ id: z.string().min(1), email: z.string() });
export type Account = z.infer<typeof accountSchema>;

export const summarySchema = z.object({ id: z.uuid(), title: z.string(), updatedAt: z.iso.datetime() });
export const accountChatSchema = summarySchema.extend({ document: chatDocumentSchema, revision: z.number().int().positive() });
export const historyPageSchema = z.object({ chats: z.array(summarySchema), cursor: z.string().nullable() });

const fields = { revision: z.number().int().positive(), replyId: z.uuid() };
export const editSchema = z.discriminatedUnion('operation', [
  z.object({ ...fields, operation: z.literal('select'), turnId: z.uuid() }),
  z.object({ ...fields, operation: z.literal('vote'), vote: voteSchema }),
]);
export type ChatEdit = z.infer<typeof editSchema>;
