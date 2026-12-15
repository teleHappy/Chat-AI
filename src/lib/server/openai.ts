import 'server-only';
import OpenAI from 'openai';
import type { Context } from '@/features/chat/reply-protocol';
import { HttpError } from './http';

export function openAIResponder() {
  const apiKey = process.env.OPENAI_API_KEY;
  const model = process.env.OPENAI_MODEL;
  if (!apiKey || !model) {
    throw new HttpError(503, 'provider_unconfigured', 'Chat service is unavailable.');
  }
  const client = new OpenAI({ apiKey, maxRetries: 0 });
  return async function* respond(context: Context, signal: AbortSignal) {
    const stream = await client.responses.create({
      model, input: context, stream: true, store: false, max_output_tokens: 2500,
    }, { signal });
    for await (const event of stream) {
      if (event.type === 'response.output_text.delta') yield event.delta;
      if (event.type === 'response.completed') return;
      if (event.type === 'response.failed' || event.type === 'response.incomplete' || event.type === 'error') {
        throw new Error('Provider did not complete');
      }
    }
    throw new Error('Provider stream interrupted');
  };
}
