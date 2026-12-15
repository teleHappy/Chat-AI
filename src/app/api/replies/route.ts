import { replyRequestSchema, type Context } from '@/features/chat/reply-protocol';
import { authenticated } from '@/lib/auth/session';
import { claimGeneration } from '@/lib/server/account-generation';
import { responseMode } from '@/lib/server/env';
import { body, checkOrigin, errorResponse, HttpError } from '@/lib/server/http';
import { openAIResponder } from '@/lib/server/openai';
import { fixtureReply } from '@/lib/server/reply-fixtures';
import { replyStream } from '@/lib/server/reply-stream';

const MAX_LIVE_STREAMS = 8;
let liveStreams = 0;

function reserveStream() {
  if (liveStreams >= MAX_LIVE_STREAMS) throw new HttpError(429, 'busy', 'Chat is busy. Please try again.');
  liveStreams++;
  return () => { liveStreams--; };
}

export async function POST(request: Request) {
  let release: (() => void) | undefined;
  try {
    checkOrigin(request);
    const input = await body(request, replyRequestSchema);
    const account = await authenticated();
    if (!account && (input.revision !== undefined || !input.context)) {
      throw new HttpError(401, 'unauthorized', 'Sign in again to access saved chats.');
    }
    const mode = responseMode();
    // Resolve provider configuration before committing an account generation claim.
    const provider = mode === 'openai' ? openAIResponder() : null;
    if (provider) release = reserveStream();
    const respond = (context: Context, signal: AbortSignal) => provider
      ? provider(context, signal) : fixtureReply(context, input.kind, signal);
    if (account && !input.context) {
      const claimed = await claimGeneration(account, input);
      if (claimed.replay) return replyStream(request, input, { ...claimed, release, respond: async function* () {} });
      return replyStream(request, input, { ...claimed, release, respond: signal => respond(claimed.context, signal) });
    }
    const context = input.context;
    if (!context || (input.kind === 'send' && context.at(-1)?.content !== input.text)) {
      throw new HttpError(400, 'invalid_context', 'Conversation context is invalid.');
    }
    return replyStream(request, input, { release, respond: signal => respond(context, signal) });
  } catch (error) {
    release?.();
    return errorResponse(error);
  }
}
