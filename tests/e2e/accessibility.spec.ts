import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('drawer is labelled, keyboard dismissible and returns focus', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('.chat-app')).not.toHaveAttribute('inert', '');
  const toggle = page.getByRole('button', { name: 'Open chat navigation' });
  await toggle.focus();
  await expect(toggle).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', { name: 'Chat navigation' })).toBeVisible();
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(results.violations.map(({ id }) => id)).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(toggle).toBeFocused();
});

test('welcome and reply states expose names and meaningful status at narrow widths', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const axe = () => new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  await expect(page.getByRole('heading', { name: /Hey, I’m Chat AI/ })).toBeVisible();
  expect((await axe()).violations.map(({ id }) => id)).toEqual([]);
  await page.getByRole('textbox', { name: 'Message' }).fill('Python code example');
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByRole('status')).toHaveText('Waiting for a reply');
  await expect(page.getByRole('status')).toHaveText('Reply complete');
  await expect(page.getByRole('button', { name: 'Copy response' })).toBeEnabled();
  await expect(page.getByRole('button', { name: 'Upvote' })).toBeEnabled();
  expect((await axe()).violations.map(({ id }) => id)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});
