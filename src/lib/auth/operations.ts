import 'server-only';
import { z } from 'zod';
import { HttpError } from '@/lib/server/http';
import { authClient } from './session';

export const credentials = z.object({ email: z.email().max(254), password: z.string().min(1).max(128) });
export const signupCredentials = credentials.extend({ password: z.string().min(8).max(128) });
export const confirmation = z.object({ email: z.email().max(254), token: z.string().regex(/^\d{6,10}$/u) });

async function configuredClient() {
  const client = await authClient();
  if (!client) throw new HttpError(503, 'auth_unavailable', 'Account services are unavailable.');
  return client;
}

export async function signIn(input: z.infer<typeof credentials>) {
  const client = await configuredClient();
  const { data, error } = await client.auth.signInWithPassword(input);
  if (error || !data.user) throw new HttpError(400, 'signin_failed', 'Check your email and password and try again.');
  return { id: data.user.id, email: data.user.email ?? input.email };
}

export async function signUp(input: z.infer<typeof signupCredentials>) {
  const client = await configuredClient();
  const { data, error } = await client.auth.signUp(input);
  if (error) throw new HttpError(400, 'signup_failed', 'We could not start sign-up. Try again in a moment.');
  return data.session && data.user
    ? { account: { id: data.user.id, email: data.user.email ?? input.email } }
    : { confirmationRequired: true };
}

export async function confirm(input: z.infer<typeof confirmation>) {
  const client = await configuredClient();
  const { data, error } = await client.auth.verifyOtp({ ...input, type: 'email' });
  if (error || !data.user || !data.session) throw new HttpError(400, 'invalid_code', 'The confirmation code is invalid or expired.');
  return { id: data.user.id, email: data.user.email ?? input.email };
}

export async function signOut() {
  const client = await configuredClient();
  const { error } = await client.auth.signOut({ scope: 'local' });
  if (error) throw new HttpError(503, 'signout_failed', 'We could not sign you out. Try again.');
}
