import { ArrowDown, Sparkles } from 'lucide-react';
import type { ReactNode, RefObject } from 'react';
import type { ReplyVersion } from './document';
import type { Exchange } from './guest-session';
import { ReplyActions } from './ReplyActions';
import { ReplyContent } from './ReplyContent';
import { REPLY_ERROR } from './reply-protocol';

export function Transcript({ scrollRef, exchanges, onScroll, jump, onJump, readLoading, pending, retry,
  busy, actions, children }: {
  scrollRef: RefObject<HTMLDivElement | null>; exchanges: Exchange[];
  onScroll: () => void; jump: boolean; onJump: () => void;
  readLoading: boolean; pending?: { turnId: string; text: string }; retry: (id: string) => void;
  busy: boolean; children: ReactNode;
  actions: {
    copy: (text: string) => void; vote: (replyId: string, value: ReplyVersion['vote']) => void;
    select: (turnId: string, replyId: string) => void; regenerate: (turnId: string) => void;
  };
}) {
  return <div className="transcript-wrap">
    <div className="transcript" ref={scrollRef} onScroll={onScroll} role="region" aria-label="Chat transcript" tabIndex={0}>
      {readLoading ? <div className="history-loading"><span className="spinner" aria-hidden="true" /><strong>Loading...</strong><span>Fetching data, it may take a while</span></div>
        : exchanges.length === 0 ? children : <div className="messages" aria-label="Conversation">
          {exchanges.map(({ turn, reply }) => {
            const active = pending?.turnId === turn.id ? pending : undefined;
            const failed = (turn.latestAttempt?.state === 'failed' || turn.latestAttempt?.state === 'pending') && !active;
            return <section className="exchange" key={turn.id} aria-label="Chat turn">
              <p className="prompt-bubble">{turn.text}</p>
              {(reply || active || failed) && <div className="reply-row">
                <span className="reply-avatar"><Sparkles size={17} aria-hidden="true" /></span>
                <div className="reply-body">
                  {reply && <><ReplyContent text={reply.sourceText} copy={actions.copy} />
                    <ReplyActions turn={turn} reply={reply} busy={busy} {...actions} /></>}
                  {active && (active.text ? <p className="draft-reply" aria-hidden="true">{active.text}</p> : <div className="waiting-dots" aria-hidden="true"><i /><i /><i /></div>)}
                  {failed && <div className="reply-error"><span>{REPLY_ERROR}</span> <button className="secondary-button" disabled={busy} onClick={() => retry(turn.id)}>Retry</button></div>}
                </div>
              </div>}
            </section>;
          })}
        </div>}
    </div>
    {jump && !readLoading && <button className="jump-button secondary-button" onClick={onJump}><ArrowDown size={16} aria-hidden="true" /> Jump to bottom</button>}
  </div>;
}
