import 'server-only';
import { setTimeout } from 'node:timers/promises';
import type { Context, ReplyRequest } from '@/features/chat/reply-protocol';

export async function* fixtureReply(context: Context, kind: ReplyRequest['kind'], signal: AbortSignal) {
  const prompt = context.at(-1)?.content ?? '';
  await setTimeout(400, undefined, { signal });
  if (prompt === 'fixture failure' && kind === 'send') throw new Error('Test failure');
  if (prompt === 'fixture interrupted') {
    yield 'Partial reply';
    throw new Error('Test interruption');
  }
  const reply = /python|code/i.test(prompt)
    ? `${kind === 'regenerate' ? 'Here is an alternative.' : 'Here is a Python example.'}\n\n\`\`\`python\ndef greet(name):\n    return f"Hello, {name}!"\n\`\`\``
    : `Here’s a starting point.\n\n${kind === 'regenerate' ? 'Try a different approach to' : 'You asked about'}: ${prompt.slice(0, 880)}`;
  for (const chunk of reply.match(/.{1,34}|\n/gu) ?? []) {
    await setTimeout(20, undefined, { signal });
    yield chunk;
  }
}
