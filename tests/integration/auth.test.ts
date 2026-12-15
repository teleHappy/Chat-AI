import { afterEach, expect, it, vi } from 'vitest';
import { POST } from '@/app/api/auth/signin/route';
import { signIn } from '@/lib/auth/operations';

vi.mock('@/lib/auth/operations', async importOriginal => ({
  ...await importOriginal<typeof import('@/lib/auth/operations')>(),
  signIn: vi.fn(),
}));
afterEach(() => vi.resetAllMocks());

function request(payload: object, origin = 'http://localhost') {
  return new Request('http://localhost/api/auth/signin', {
    method: 'POST', headers: { origin, 'content-type': 'application/json' }, body: JSON.stringify(payload),
  });
}

it('rejects invalid or cross-origin credentials before invoking auth', async () => {
  expect((await POST(request({ email: 'invalid' }))).status).toBe(400);
  expect((await POST(request({ email: 'tester@example.com', password: 'secret' }, 'http://other.test'))).status).toBe(403);
  expect(signIn).not.toHaveBeenCalled();
});
it('returns only the verified account metadata on successful sign-in', async () => {
  vi.mocked(signIn).mockResolvedValue({ id: 'account', email: 'tester@example.com' });
  const result = await POST(request({ email: 'tester@example.com', password: 'secret' }));
  expect(await result.json()).toEqual({ account: { id: 'account', email: 'tester@example.com' } });
});
