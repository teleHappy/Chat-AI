import { z } from 'zod';
import { promptSource, promptText, REPLY_LIMIT } from './document';

export const CONTEXT_BYTES = 100_000;
export const contextSchema = z.array(z.object({
  role: z.enum(['user', 'assistant']), content: z.string().min(1).max(REPLY_LIMIT),
})).min(1).max(100).refine(messages => messages.at(-1)?.role === 'user' &&
  messages.every((message, index) => message.role === (index % 2 === 0 ? 'user' : 'assistant')) &&
  new TextEncoder().encode(JSON.stringify(messages)).length <= CONTEXT_BYTES);
export type Context = z.infer<typeof contextSchema>;

const common = { chatId: z.uuid(), turnId: z.uuid(), requestId: z.uuid(),
  revision: z.number().int().nonnegative().optional(), context: contextSchema.optional() };
export const replyRequestSchema = z.discriminatedUnion('kind', [
  z.object({ ...common, kind: z.literal('send'), text: promptText, source: promptSource, parentId: z.uuid().optional() }),
  z.object({ ...common, kind: z.literal('retry'), failedRequestId: z.uuid() }),
  z.object({ ...common, kind: z.literal('regenerate') }),
]);
export type ReplyRequest = z.infer<typeof replyRequestSchema>;

const identity = { requestId: z.uuid() };
export const replyEventSchema = z.discriminatedUnion('type', [
  z.object({ ...identity, type: z.literal('accepted'), chatId: z.uuid(), turnId: z.uuid(), revision: z.number().int().optional() }),
  z.object({ ...identity, type: z.literal('delta'), text: z.string() }),
  z.object({ ...identity, type: z.literal('completed'), replyId: z.uuid(), text: z.string().min(1).max(REPLY_LIMIT), revision: z.number().int().optional() }),
  z.object({ ...identity, type: z.literal('failed'), code: z.string(), retryable: z.boolean() }),
]);
export type ReplyEvent = z.infer<typeof replyEventSchema>;
export const safeErrorSchema = z.object({ code: z.string(), message: z.string() });
export const REPLY_ERROR = 'An error occurred. Please try again';
