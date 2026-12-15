import { beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from '@/app/api/replies/route';

const id = '10000000-0000-4000-8000-000000000001';
const turnId = '10000000-0000-4000-8000-000000000002';
const requestId = '10000000-0000-4000-8000-000000000003';
function send(text: string, extra: object = {}) {
  return POST(new Request('http://localhost/api/replies', {
    method: 'POST', headers: { origin: 'http://localhost', 'content-type': 'application/json' },
    body: JSON.stringify({ chatId: id, turnId, requestId, kind: 'send', text, source: 'typed',
      context: [{ role: 'user', content: text }], ...extra }),
  }));
}
describe('reply contract', () => {
  beforeEach(() => { vi.stubEnv('CHAT_RESPONSE_MODE', 'fixture'); });
  it('accepts, streams deltas and closes with a matching terminal event', async () => {
    const response = await send('hello');
    expect(response.status).toBe(200);
    const events = (await response.text()).trim().split('\n\n').map(line => JSON.parse(line.slice(6)));
    expect(events[0]).toMatchObject({ type: 'accepted', requestId });
    expect(events.at(-1)).toMatchObject({ type: 'completed', requestId });
    expect(events.slice(1, -1).map(event => event.text).join('')).toBe(events.at(-1).text);
  });
  it('reports interruption without completing partial output', async () => {
    const response = await send('fixture interrupted');
    const stream = await response.text();
    expect(stream).toContain('"type":"delta"');
    expect(stream).toContain('"type":"failed"');
    expect(stream).not.toContain('"type":"completed"');
  });
  it('rejects blank text, injected roles and oversized requests', async () => {
    expect((await send(' ')).status).toBe(400);
    expect((await send('hi', { context: [{ role: 'system', content: 'invalid role' }] })).status).toBe(400);
    expect((await send('a'.repeat(129_000))).status).toBe(413);
  });
  it('does not treat an earlier reply from a context as the regeneration target', async () => {
    const response = await send('Python code', { kind: 'regenerate', context: [
      { role: 'user', content: 'Original question' },
      { role: 'assistant', content: 'Original reply' },
      { role: 'user', content: 'Python code' },
    ] });
    expect(await response.text()).toContain('def greet');
  });
});
