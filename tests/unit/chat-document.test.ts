import { describe, expect, it } from 'vitest';
import { appendTurn, chatDocumentSchema, emptyDocument, startAttempt, finishAttempt } from '@/features/chat/document';

const first = '10000000-0000-4000-8000-000000000001';
const second = '10000000-0000-4000-8000-000000000002';
const attemptId = '10000000-0000-4000-8000-000000000003';
const otherId = '10000000-0000-4000-8000-000000000004';
const time = '2026-12-15T12:00:00.000Z';

describe('chat graph', () => {
  it('preserves valid prompt whitespace and rejects blank prompts, orphans and unknown versions', () => {
    const doc = appendTurn(emptyDocument(), { id: first, text: '  hi\nthere  ', source: 'typed', createdAt: time });
    expect(chatDocumentSchema.parse(doc).turns[first].text).toBe('  hi\nthere  ');
    expect(chatDocumentSchema.safeParse({ ...doc, schemaVersion: 2 }).success).toBe(false);
    expect(chatDocumentSchema.safeParse({ ...doc, rootTurnId: second }).success).toBe(false);
    expect(chatDocumentSchema.safeParse({ ...doc, turns: { ...doc.turns, [first]: { ...doc.turns[first], text: '  ' } } }).success).toBe(false);
  });

  it('rejects stale attempt results and keeps an accepted failed prompt retryable', () => {
    const doc = appendTurn(emptyDocument(), { id: first, text: 'Hello', source: 'typed', createdAt: time });
    const pending = startAttempt(doc, first, attemptId, 'send', time);
    expect(() => finishAttempt(pending, first, otherId, time, 'late')).toThrow();
    const failed = finishAttempt(pending, first, attemptId, time, null);
    expect(failed.turns[first].latestAttempt?.state).toBe('failed');
    const retried = startAttempt(failed, first, otherId, 'retry', time);
    expect(() => finishAttempt(retried, first, attemptId, time, 'late')).toThrow();
  });
});
