import 'server-only';
import { REPLY_LIMIT } from '@/features/chat/document';
import type { ReplyEvent, ReplyRequest } from '@/features/chat/reply-protocol';
import { privateHeaders } from './http';

type Session = {
  revision?: number;
  respond: (signal: AbortSignal) => AsyncIterable<string>;
  complete?: (text: string) => Promise<number>;
  fail?: () => Promise<unknown>;
  release?: () => void;
  replay?: { text: string; replyId: string };
};

export function replyStream(request: Request, input: ReplyRequest, session: Session) {
  const local = new AbortController();
  const signal = AbortSignal.any([request.signal, local.signal, AbortSignal.timeout(45_000)]);
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      function emit(event: ReplyEvent) {
        if (!local.signal.aborted && !request.signal.aborted) controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
      }
      const { requestId, chatId, turnId } = input;
      try {
        emit({ type: 'accepted', requestId, chatId, turnId, revision: session.revision });
        if (session.replay) {
          emit({ type: 'completed', requestId, revision: session.revision, ...session.replay });
          return;
        }
        let text = '';
        for await (const chunk of session.respond(signal)) {
          text += chunk;
          if (signal.aborted || text.length > REPLY_LIMIT) throw new Error('Response limit reached');
          emit({ type: 'delta', requestId, text: chunk });
        }
        if (!text.trim() || signal.aborted) throw new Error('No completed reply');
        const revision = await session.complete?.(text);
        emit({ type: 'completed', requestId, replyId: requestId, text, revision });
      } catch {
        await session.fail?.().catch(() => undefined);
        emit({ type: 'failed', requestId, code: 'reply_failed', retryable: true });
      } finally {
        session.release?.();
        if (!local.signal.aborted) controller.close();
      }
    },
    cancel() { local.abort(); },
  });
  return new Response(stream, { headers: { ...privateHeaders, 'Content-Type': 'text/event-stream; charset=utf-8', 'X-Accel-Buffering': 'no' } });
}
