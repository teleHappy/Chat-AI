import { expect, test } from '@playwright/test';

test('starts a conversation and streams a follow-up', async ({ page }) => {
  await page.goto('/');
  const composer = page.getByRole('textbox', { name: 'Message' });
  await expect(page.getByRole('button', { name: 'Submit' })).toBeDisabled();
  await composer.fill('   ');
  await expect(page.getByRole('button', { name: 'Submit' })).toBeDisabled();
  await page.getByRole('button', { name: /Draft email/ }).click();
  await expect(page.getByText(/Here’s a starting point/)).toBeVisible();
  await expect(page.getByRole('status')).toHaveText('Reply complete');
  await composer.fill('Second line\nNew paragraph');
  await expect(composer).toHaveValue('Second line\nNew paragraph');
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByText(/Here’s a starting point/)).toHaveCount(2);
});

test('shows pending state before a failed reply and retries the original prompt', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('textbox', { name: 'Message' }).fill('fixture failure');
  await expect(page.getByRole('textbox', { name: 'Message' })).toHaveValue('fixture failure');
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByRole('status')).toHaveText('Waiting for a reply');
  await expect(page.getByText('An error occurred. Please try again')).toBeVisible();
  await page.getByRole('button', { name: 'Retry' }).click();
  await expect(page.getByText(/Here’s a starting point/)).toBeVisible();
  await expect(page.getByRole('main').getByText('fixture failure', { exact: true })).toHaveCount(1);
});

test('keeps the reading position while generating a follow-up and can jump to the bottom', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 580 });
  await page.goto('/');
  const composer = page.getByRole('textbox', { name: 'Message' });
  await composer.fill('A long first prompt\n'.repeat(27));
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByRole('status')).toHaveText('Reply complete');
  const transcript = page.locator('.transcript');
  await transcript.evaluate(element => { element.scrollTop = 0; });
  await expect(page.getByRole('button', { name: 'Jump to bottom' })).toBeVisible();
  await composer.fill('A short follow-up');
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByRole('status')).toHaveText('Reply complete');
  expect(await transcript.evaluate(element => element.scrollTop)).toBe(0);
  await page.getByRole('button', { name: 'Jump to bottom' }).click();
  await expect.poll(() => transcript.evaluate(element => element.scrollHeight - element.clientHeight - element.scrollTop)).toBeLessThan(28);
});
