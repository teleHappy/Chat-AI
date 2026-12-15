import { ChevronLeft, ChevronRight, Copy, RefreshCw, ThumbsDown, ThumbsUp } from 'lucide-react';
import type { ReplyVersion, Turn } from './document';

export function ReplyActions({ turn, reply, busy, copy, vote, select, regenerate }: {
  turn: Turn; reply: ReplyVersion; busy: boolean;
  copy: (text: string) => void;
  vote: (replyId: string, value: ReplyVersion['vote']) => void;
  select: (turnId: string, replyId: string) => void;
  regenerate: (turnId: string) => void;
}) {
  const index = turn.versionIds.indexOf(reply.id);
  return <div className="reply-actions" aria-label="Response actions">
    {turn.versionIds.length > 1 && <div className="reply-version">
      <button className="icon-button" data-tooltip="Previous version" aria-label="Previous version" disabled={busy || index === 0}
        onClick={() => select(turn.id, turn.versionIds[index - 1])}><ChevronLeft size={17} aria-hidden="true" /></button>
      <span aria-label={`Version ${index + 1} of ${turn.versionIds.length}`}>{index + 1}/{turn.versionIds.length}</span>
      <button className="icon-button" data-tooltip="Next version" aria-label="Next version" disabled={busy || index + 1 === turn.versionIds.length}
        onClick={() => select(turn.id, turn.versionIds[index + 1])}><ChevronRight size={17} aria-hidden="true" /></button>
    </div>}
    <button className="icon-button" data-tooltip="Copy response" aria-label="Copy response" onClick={() => copy(reply.sourceText)}><Copy size={17} aria-hidden="true" /></button>
    <button className="plain-button regenerate" disabled={busy} onClick={() => regenerate(turn.id)}><RefreshCw size={17} aria-hidden="true" /> Regenerate</button>
    <div className="vote-actions" aria-label="Rate this response">
      {index > 0 && reply.vote === 'none' && <span className="feedback-invitation">Was this helpful?</span>}
      <button className="icon-button" data-tooltip="Upvote" aria-label="Upvote" aria-pressed={reply.vote === 'up'} disabled={busy}
        onClick={() => vote(reply.id, reply.vote === 'up' ? 'none' : 'up')}><ThumbsUp size={17} aria-hidden="true" /></button>
      <button className="icon-button" data-tooltip="Downvote" aria-label="Downvote" aria-pressed={reply.vote === 'down'} disabled={busy}
        onClick={() => vote(reply.id, reply.vote === 'down' ? 'none' : 'down')}><ThumbsDown size={17} aria-hidden="true" /></button>
    </div>
  </div>;
}
