import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import type { Database } from '@/lib/server/database.types';
import { HttpError } from '@/lib/server/http';
import { supabaseConfig } from './config';

export async function authClient() {
  const config = supabaseConfig();
  if (!config) return null;
  const jar = await cookies();
  return createServerClient<Database>(config.url, config.key, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: values => {
        try { values.forEach(({ name, value, options }) => jar.set(name, value, options)); }
        catch { /* On Server Components, proxy.ts refreshes cookie state. */ }
      },
    },
  });
}

export async function authenticated() {
  const client = await authClient();
  if (!client) return null;
  const { data } = await client.auth.getClaims();
  const id = data?.claims.sub;
  if (!id) return null;
  const email = typeof data?.claims.email === 'string' ? data.claims.email : '';
  return { client, account: { id, email } };
}

export async function requireAccount() {
  const session = await authenticated();
  if (!session) throw new HttpError(401, 'unauthorized', 'Sign in to access saved chats.');
  return session;
}
export type SignedIn = Awaited<ReturnType<typeof requireAccount>>;
