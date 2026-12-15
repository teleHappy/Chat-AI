import { useState, type FormEvent } from 'react';
import { z } from 'zod';
import { accountSchema, type Account } from './account-protocol';
import { ChatDialog } from './ChatDialog';
import { fetchJson } from './useChatHistory';

export type AccountView = 'signin' | 'signup' | 'settings';
const responseSchema = z.object({ account: accountSchema.optional(), confirmationRequired: z.boolean().optional() });

export function AccountViews({ kind, account, close, signedIn, signOut, switchTo }: {
  kind: AccountView; account: Account | null; close: () => void; signedIn: (account: Account) => void;
  signOut: () => void; switchTo: (kind: AccountView) => void;
}) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [token, setToken] = useState('');
  const [confirmation, setConfirmation] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const title = kind === 'settings' ? 'Account settings' : confirmation ? 'Confirm your email'
    : kind === 'signup' ? 'Create account' : 'Sign in';

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const data = await fetchJson(`/api/auth/${confirmation ? 'confirm' : kind}`, responseSchema, {
        method: 'POST', body: JSON.stringify(confirmation ? { email, token } : { email, password }),
      });
      if (data.account) signedIn(data.account);
      else if (data.confirmationRequired) {
        setPassword('');
        setConfirmation(true);
      } else setError('Account services are unavailable.');
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'Please try again.'); }
    finally { setBusy(false); }
  }

  return <ChatDialog title={title} onClose={() => { if (!busy) close(); }}>
    {kind === 'settings' ? <div>
      <p>Signed in as <strong>{account?.email}</strong></p>
      <button className="secondary-button" onClick={signOut}>Sign out</button>
    </div> : <form className="account-form" onSubmit={submit}>
      {!confirmation ? <>
        <label htmlFor="email">Email</label>
        <input type="email" id="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)} disabled={busy} />
        <label htmlFor="password">Password</label>
        <input type="password" id="password" autoComplete={kind === 'signup' ? 'new-password' : 'current-password'}
          value={password} minLength={kind === 'signup' ? 8 : undefined} maxLength={128}
          onChange={event => setPassword(event.target.value)} required disabled={busy} />
      </> : <>
        <p>Enter the confirmation code sent to {email}.</p>
        <label htmlFor="confirmation-code">Confirmation code</label>
        <input id="confirmation-code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6,10}"
          value={token} onChange={event => setToken(event.target.value)} required disabled={busy} />
      </>}
      {error && <div role="alert" className="field-error">{error}</div>}
      <button className="primary-button" disabled={busy}>{busy ? 'Please wait…' : title}</button>
      {!confirmation && <button type="button" className="plain-button" disabled={busy}
        onClick={() => switchTo(kind === 'signup' ? 'signin' : 'signup')}>
        {kind === 'signup' ? 'Already have an account? Sign in' : 'New to Chat AI? Create an account'}
      </button>}
    </form>}
  </ChatDialog>;
}
