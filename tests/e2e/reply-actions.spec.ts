import { expect, test } from '@playwright/test';

test('copies exact code, preserves a vote, and restores a prior continuation', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
      writeText: async (text: string) => document.documentElement.setAttribute('data-copied', text),
    } });
  });
  await page.goto('/');
  const input = page.getByRole('textbox', { name: 'Message' });
  const submit = page.getByRole('button', { name: 'Submit' });
  await input.fill('Show Python code');
  await submit.click();
  await page.getByRole('button', { name: 'Copy code' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-copied', 'def greet(name):\n    return f"Hello, {name}!"\n');
  await page.getByRole('button', { name: 'Copy response' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-copied', /Here is a Python example/);
  await page.getByRole('button', { name: 'Upvote' }).click();
  await input.fill('First continuation');
  await submit.click();
  await expect(page.getByText(/You asked about: First continuation/)).toBeVisible();
  await page.getByRole('button', { name: 'Regenerate' }).first().click();
  await expect(page.getByText('2/2')).toBeVisible();
  await expect(page.getByText('First continuation', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Previous version' }).click();
  await expect(page.getByText('First continuation', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Upvote' }).first()).toHaveAttribute('aria-pressed', 'true');
});

test('shows recoverable clipboard failure and keeps the copy action available', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
      writeText: async () => { throw new Error('Clipboard is unavailable'); },
    } });
  });
  await page.goto('/');
  await page.getByRole('textbox', { name: 'Message' }).fill('Python code');
  await page.getByRole('button', { name: 'Submit' }).click();
  const copy = page.getByRole('button', { name: 'Copy code' });
  await copy.click();
  await expect(page.getByRole('alert').filter({ hasText: 'Could not copy. Please try again.' })).toBeVisible();
  await expect(copy).toBeEnabled();
});
