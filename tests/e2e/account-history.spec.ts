import { expect, test } from '@playwright/test';

test('guest exit confirmation can cancel or discard session history', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('textbox', { name: 'Message' }).fill('Temporary account test');
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByText(/Here’s a starting point/)).toBeVisible();
  await page.getByRole('button', { name: 'Leave chat' }).click();
  await expect(page.getByRole('dialog', { name: 'Save your chat history?' })).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click();
  await expect(page.getByRole('main').getByText('Temporary account test', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Leave chat' }).click();
  await page.getByRole('button', { name: 'Leave anyway' }).click();
  await expect(page.getByText('Temporary account test', { exact: true })).not.toBeVisible();
  await expect(page.getByRole('button', { name: /Draft email/ })).toBeVisible();
});

test('sign-in transfers guest history once and displays the account navigation', async ({ page }) => {
  const account = { id: '10000000-0000-4000-8000-000000000001', email: 'visitor@example.com' };
  let imports = 0;
  let signIns = 0;
  let chats: { id: string; title: string; updatedAt: string; document: unknown; revision: number }[] = [];
  await page.route('**/api/auth/signin', route => {
    signIns++;
    return signIns === 1
      ? route.fulfill({ status: 400, json: { message: 'Check your email and password and try again.' } })
      : route.fulfill({ json: { account } });
  });
  await page.route('**/api/auth/signout', route => route.fulfill({ json: { signedOut: true } }));
  await page.route('**/api/chats/import', async route => {
    imports++;
    const [{ chatId, document }] = route.request().postDataJSON().chats;
    if (imports === 1) return route.fulfill({ status: 503, json: { message: 'Please try again.' } });
    chats = [{ id: chatId, document, title: 'Save this chat', updatedAt: new Date().toISOString(), revision: 1 }];
    await route.fulfill({ json: { chatIds: [chatId] } });
  });
  await page.route('**/api/chats', route => route.fulfill({ json: { chats, cursor: null } }));
  await page.route('**/api/chats/*', async route => {
    if (new URL(route.request().url()).pathname.endsWith('/import')) return route.fallback();
    await new Promise(resolve => setTimeout(resolve, 350));
    await route.fulfill({ json: { chat: chats[0] } });
  });
  await page.goto('/');
  await page.getByRole('textbox', { name: 'Message' }).fill('Save this chat');
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByText(/Here’s a starting point/)).toBeVisible();
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.getByLabel('Email').fill(account.email);
  await page.getByLabel('Password', { exact: true }).fill('long-password-test');
  await page.getByRole('dialog').getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('dialog').getByRole('alert')).toHaveText('Check your email and password and try again.');
  await page.getByRole('dialog').getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.getByRole('button', { name: 'Retry saving chats' }).click();
  await expect(page.getByRole('button', { name: 'Save this chat', exact: true })).toBeVisible();
  await expect(page.getByText('visitor@example.com', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Save this chat', exact: true }).click();
  await expect(page.getByText('Fetching data, it may take a while')).toBeVisible();
  await expect(page.getByRole('main').getByText('Save this chat', { exact: true })).toBeVisible();
  await page.getByText(account.email, { exact: true }).click();
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Account settings' })).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Save this chat', exact: true })).toHaveCount(0);
  expect(imports).toBe(2);
});

test('email confirmation preserves guest state even when signing up during a reply', async ({ page }) => {
  const account = { id: '10000000-0000-4000-8000-000000000002', email: 'new@example.com' };
  await page.route('**/api/replies', route => new Promise<void>(resolve => {
    setTimeout(() => { void route.abort().catch(() => undefined).finally(resolve); }, 2500);
  }));
  await page.route('**/api/auth/signup', route => route.fulfill({ json: { confirmationRequired: true } }));
  await page.route('**/api/auth/confirm', route => route.fulfill({ json: { account } }));
  await page.route('**/api/chats', route => route.fulfill({ json: { chats: [], cursor: null } }));
  await page.route('**/api/chats/import', async route => {
    const [{ chatId, document }] = route.request().postDataJSON().chats;
    expect(document.turns[document.rootTurnId].text).toBe('Keep this prompt');
    expect(document.turns[document.rootTurnId].latestAttempt.state).toBe('failed');
    await route.fulfill({ json: { chatIds: [chatId] } });
  });
  await page.goto('/');
  await page.getByRole('textbox', { name: 'Message' }).fill('Keep this prompt');
  await page.getByRole('button', { name: 'Submit' }).click();
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await page.getByLabel('Email').fill(account.email);
  await page.getByLabel('Password', { exact: true }).fill('test-password-123');
  await page.getByRole('dialog').getByRole('button', { name: 'Create account' }).click();
  await page.getByLabel('Confirmation code').fill('123456');
  await page.getByRole('dialog').getByRole('button', { name: 'Confirm your email' }).click();
  await expect(page.getByRole('status')).toHaveText('Guest chats saved');
  await expect(page.getByText(account.email)).toBeVisible();
});

test('a late saved history response cannot replace a newer selection', async ({ page }) => {
  const account = { id: '10000000-0000-4000-8000-000000000099', email: 'history@example.com' };
  const first = '10000000-0000-4000-8000-000000000091';
  const second = '10000000-0000-4000-8000-000000000092';
  const now = '2026-12-15T12:00:00.000Z';
  function chat(id: string, title: string) {
    return { id, title, updatedAt: now, revision: 1, document: {
      schemaVersion: 1, rootTurnId: id, replies: {}, turns: { [id]: {
        id, text: `${title} contents`, source: 'typed', createdAt: now,
        versionIds: [], selectedVersionId: null, latestAttempt: null,
      } },
    } };
  }
  const older = chat(first, 'Earlier saved chat');
  const newer = chat(second, 'Next saved chat');
  await page.route('**/api/auth/signin', route => route.fulfill({ json: { account } }));
  await page.route('**/api/chats', route => route.fulfill({ json: { chats: [newer, older], cursor: null } }));
  let releaseOlder: () => void = () => {};
  const held = new Promise<void>(resolve => { releaseOlder = resolve; });
  await page.route(`**/api/chats/${first}`, async route => {
    await held;
    await route.fulfill({ json: { chat: older } }).catch(() => undefined);
  });
  await page.route(`**/api/chats/${second}`, route => route.fulfill({ json: { chat: newer } }));
  await page.goto('/');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.getByLabel('Email').fill(account.email);
  await page.getByLabel('Password', { exact: true }).fill('test-password-123');
  await page.getByRole('dialog').getByRole('button', { name: 'Sign in', exact: true }).click();
  try {
    await page.getByRole('button', { name: older.title, exact: true }).click();
    await expect(page.getByText('Fetching data, it may take a while')).toBeVisible();
    await page.getByRole('button', { name: newer.title, exact: true }).click();
    await expect(page.getByText('Next saved chat contents')).toBeVisible();
  } finally {
    releaseOlder();
  }
  await expect(page.getByText('Earlier saved chat contents')).toHaveCount(0);
  await expect(page.getByRole('button', { name: newer.title, exact: true })).toHaveAttribute('aria-current', 'true');
});
