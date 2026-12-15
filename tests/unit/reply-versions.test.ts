import { expect, it } from 'vitest';
import { appendTurn, emptyDocument, finishAttempt, startAttempt } from '@/features/chat/document';
import { selectVersion, setVote } from '@/features/chat/reply-versions';
import { selectedPath } from '@/features/chat/guest-session';
import { codeBody } from '@/features/chat/code-block';

const ids = [1, 2, 3, 4, 5].map(n => `10000000-0000-4000-8000-00000000000${n}`);
const [turn, original, later, laterReply, alternative] = ids;
const now = '2026-12-15T12:00:00.000Z';

it('restores the original continuation and vote when switching back', () => {
  let doc = appendTurn(emptyDocument(), { id: turn, text: 'First', source: 'typed', createdAt: now });
  doc = finishAttempt(startAttempt(doc, turn, original, 'send', now), turn, original, now, 'Original');
  doc = setVote(doc, original, 'up');
  doc = appendTurn(doc, { id: later, text: 'Follow-up', source: 'typed', createdAt: now }, original);
  doc = finishAttempt(startAttempt(doc, later, laterReply, 'send', now), later, laterReply, now, 'Later');
  const failed = finishAttempt(startAttempt(doc, turn, alternative, 'regenerate', now), turn, alternative, now, null);
  expect(selectedPath(failed).map(item => item.reply?.sourceText)).toEqual(['Original', 'Later']);
  expect(failed.replies[original].vote).toBe('up');
  doc = finishAttempt(startAttempt(doc, turn, alternative, 'regenerate', now), turn, alternative, now, 'Alternative');
  expect(selectedPath(doc).map(item => item.reply?.sourceText)).toEqual(['Alternative']);
  expect(doc.replies[alternative].vote).toBe('none');
  expect(selectedPath(selectVersion(doc, turn, original)).map(item => item.reply?.sourceText)).toEqual(['Original', 'Later']);
  expect(doc.replies[original].vote).toBe('up');
});

it('extracts code without trimming indentation, blank lines, or line endings', () => {
  expect(codeBody('~~~python\r\n  x = 1\r\n\r\n~~~', 'fallback')).toBe('  x = 1\r\n\r\n');
});
