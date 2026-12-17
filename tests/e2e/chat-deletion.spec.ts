import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const account = { id: '10000000-0000-4000-8000-000000000001', email: 'visitor@example.com' };

async function send(page: Page, text: string) {
  await page.getByRole('textbox', { name: 'Message' }).fill(text);
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByRole('status')).toHaveText('Reply complete');
}

async function signIn(page: Page) {
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.getByLabel('Email').fill(account.email);
  await page.getByLabel('Password', { exact: true }).fill('test-password-123');
  await page.getByRole('dialog').getByRole('button', { name: 'Sign in', exact: true }).click();
}

for (const width of [375, 768, 1440]) {
  test(`sidebar deletion preserves or clears the active guest chat at ${width}px`, async ({ page }) => {
    const longTitle = 'AnExtremelyLongChatTitleWithoutAnySpacesToCheckThatItWrapsInTheDialog';
    await page.setViewportSize({ width, height: 812 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const openDrawer = () => page.getByRole('button', { name: 'Open chat navigation' }).click();
    const navigation = page.getByRole('navigation', { name: 'Chat history' });
    const welcome = page.getByRole('heading', { name: /Hey, I’m Chat AI/ });
    const startNew = page.getByRole('button', { name: 'Start new chat' });
    const dialog = page.getByRole('dialog', { name: 'Delete chat?' });
    const remove = (title: string) => navigation.getByRole('button', { name: `Delete chat: ${title}`, exact: true });
    const confirm = () => dialog.getByRole('button', { name: 'Delete chat', exact: true }).click();
    const historyOrder = navigation.locator('.history-row .history-chip');

    await send(page, longTitle);
    if (width < 1024) await openDrawer();
    await startNew.click();
    await send(page, 'Keep this chat open');
    const composer = page.getByRole('textbox', { name: 'Message' });
    await composer.fill('Keep this draft');

    if (width < 1024) await openDrawer();
    await expect(historyOrder).toHaveText(['Keep this chat open', longTitle]);
    const target = remove(longTitle);
    await target.focus();
    await page.keyboard.press('Enter');
    await expect(dialog.getByText(longTitle, { exact: true })).toBeVisible();
    await expect(dialog.getByText(/permanently deleted/)).toBeVisible();
    expect(await dialog.evaluate(element => element.scrollWidth)).toBeLessThanOrEqual(
      await dialog.evaluate(element => element.clientWidth),
    );
    const axe = await new AxeBuilder({ page }).include('.delete-chat-dialog')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(axe.violations.map(({ id }) => id)).toEqual([]);
    await page.keyboard.press('Escape');
    await expect(target).toBeFocused();
    await target.click();
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(target).toBeFocused();
    await expect(historyOrder).toHaveText(['Keep this chat open', longTitle]);

    await target.click();
    await confirm();
    await expect(historyOrder).toHaveText(['Keep this chat open']);
    await expect(historyOrder.first()).toBeFocused();
    await expect(historyOrder.first()).toHaveAttribute('aria-current', 'true');
    await expect(page.getByRole('status')).toHaveText('Chat deleted.');
    if (width < 1024) await page.keyboard.press('Escape');
    await expect(composer).toHaveValue('Keep this draft');
    if (width < 1024) await openDrawer();
    await remove('Keep this chat open').click();
    await confirm();
    await expect(startNew).toBeFocused();
    await expect(navigation.getByRole('button', { name: /Delete chat:/ })).toHaveCount(0);
    if (width < 1024) await page.keyboard.press('Escape');
    await expect(welcome).toBeVisible();
    await expect(composer).toHaveValue('');
  });
}

test('guest sign-in transfers only conversations left after deletion', async ({ page }) => {
  let imports = 0;
  await page.route('**/api/auth/signin', route => route.fulfill({ json: { account } }));
  await page.route('**/api/chats', route => route.fulfill({ json: { chats: [], cursor: null } }));
  await page.route('**/api/chats/import', async route => {
    imports++;
    const chats = route.request().postDataJSON().chats;
    expect(chats).toHaveLength(1);
    const [{ chatId, document }] = chats;
    expect(document.turns[document.rootTurnId].text).toBe('Keep for import');
    await route.fulfill({ json: { chatIds: [chatId] } });
  });
  await page.goto('/');
  await send(page, 'Keep for import');
  await page.getByRole('button', { name: 'Start new chat' }).click();
  await send(page, 'Remove before import');
  await page.getByRole('button', { name: 'Delete chat: Remove before import', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete chat', exact: true }).click();
  await signIn(page);
  await expect(page.getByRole('status')).toHaveText('Guest chats saved');
  expect(imports).toBe(1);
});

test('deleting a guest chat during generation allows a new reply', async ({ page }) => {
  let releaseReply = () => {};
  const heldReply = new Promise<void>(resolve => { releaseReply = resolve; });
  await page.route('**/api/replies', async route => {
    const input = route.request().postDataJSON();
    if (input.text !== 'Delete while replying') return route.continue();
    await heldReply;
    await route.continue().catch(() => undefined);
  });
  await page.goto('/');
  await page.getByRole('textbox', { name: 'Message' }).fill('Delete while replying');
  await page.getByRole('button', { name: 'Submit' }).click();
  try {
    await expect(page.getByRole('status')).toHaveText('Waiting for a reply');
    await page.getByRole('button', { name: 'Delete chat: Delete while replying' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Delete chat', exact: true }).click();
  } finally {
    releaseReply();
  }
  await send(page, 'Start after deletion');
  await expect(page.getByText('Delete while replying', { exact: true })).toHaveCount(0);
});

test('saved deletion retries once and ignores late history responses', async ({ page }) => {
  const id = '10000000-0000-4000-8000-000000000003';
  const title = 'Saved chat';
  const updatedAt = '2026-12-15T12:00:00.000Z';
  const chat = { id, title, updatedAt, revision: 1, document: {
    schemaVersion: 1, rootTurnId: id, replies: {}, turns: { [id]: {
      id, text: 'Late saved transcript', source: 'typed', createdAt: updatedAt,
      versionIds: [], selectedVersionId: null, latestAttempt: null,
    } },
  } };
  let deleted = false;
  let deletes = 0;
  let releaseRead = () => {};
  let releasePage = () => {};
  let releaseDelete = () => {};
  const heldRead = new Promise<void>(resolve => { releaseRead = resolve; });
  const heldPage = new Promise<void>(resolve => { releasePage = resolve; });
  const heldDelete = new Promise<void>(resolve => { releaseDelete = resolve; });

  await page.route('**/api/auth/signin', route => route.fulfill({ json: { account } }));
  await page.route('**/api/chats', route => route.fulfill({ json: { chats: deleted ? [] : [chat], cursor: deleted ? null : 'next' } }));
  await page.route('**/api/chats?cursor=next', async route => {
    await heldPage;
    await route.fulfill({ json: { chats: [chat], cursor: null } });
  });
  await page.route(`**/api/chats/${id}`, async route => {
    if (route.request().method() === 'DELETE') {
      deletes++;
      if (deletes === 1) {
        await heldDelete;
        await route.fulfill({ status: 503, json: { message: 'Please try again.' } });
      } else {
        deleted = true;
        await route.fulfill({ json: { deleted: true } });
      }
    } else {
      await heldRead;
      await route.fulfill({ json: { chat } }).catch(() => undefined);
    }
  });
  await page.goto('/');
  await signIn(page);
  const chip = page.getByRole('button', { name: title, exact: true });
  const dialog = page.getByRole('dialog', { name: 'Delete chat?' });
  try {
    await page.getByRole('button', { name: 'More chats' }).click();
    await chip.click();
    await expect(page.getByText('Fetching data, it may take a while')).toBeVisible();
    await page.getByRole('button', { name: `Delete chat: ${title}` }).click();
    await dialog.getByRole('button', { name: 'Delete chat', exact: true }).click();
    const pending = dialog.getByRole('button', { name: 'Deleting…' });
    await expect(pending).toBeDisabled();
    await pending.press('Enter');
    await page.keyboard.press('Escape');
    await expect(dialog).toBeVisible();
    releaseDelete();
    await expect(dialog.getByRole('alert')).toHaveText('Could not delete this chat. Please try again.');
    expect(deletes).toBe(1);
    await expect(chip).toHaveAttribute('aria-current', 'true');
    await dialog.getByRole('button', { name: 'Delete chat', exact: true }).click();
    await expect(page.getByRole('status')).toHaveText('Chat deleted.');
  } finally {
    releaseDelete();
    releaseRead();
    releasePage();
  }
  await expect(page.getByRole('button', { name: 'More chats' })).toHaveCount(0);
  await expect(chip).toHaveCount(0);
  await expect(page.getByText('Late saved transcript')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: /Hey, I’m Chat AI/ })).toBeVisible();
  await page.reload();
  await signIn(page);
  await expect(page.getByText(account.email)).toBeVisible();
  await expect(chip).toHaveCount(0);
  expect(deletes).toBe(2);
});
