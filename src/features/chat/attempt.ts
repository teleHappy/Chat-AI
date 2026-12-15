import { z } from 'zod';

export const operationSchema = z.enum(['send', 'retry', 'regenerate']);
export type Operation = z.infer<typeof operationSchema>;
export const attemptSchema = z.object({
  requestId: z.uuid(),
  kind: operationSchema,
  targetTurnId: z.uuid(),
  startedAt: z.iso.datetime(),
  expiresAt: z.iso.datetime(),
  state: z.enum(['pending', 'failed', 'completed']),
  replyId: z.uuid().nullable(),
});
export type Attempt = z.infer<typeof attemptSchema>;
export const ATTEMPT_MS = 60_000;
