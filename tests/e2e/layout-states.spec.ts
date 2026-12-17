import { expect, test } from '@playwright/test';

for (const width of [375, 768, 1440]) {
  test(`welcome layout and multiline composer at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 812 });
    await page.goto('/');
    await expect(page.getByRole('button', { name: /Draft email/ })).toBeVisible();
    if (width < 1024) {
      await page.getByRole('button', { name: 'Open chat navigation' }).click();
      await expect(page.getByRole('dialog', { name: 'Chat navigation' })).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog', { name: 'Chat navigation' })).not.toBeVisible();
    } else {
      await expect(page.getByRole('navigation', { name: 'Chat history' })).toBeVisible();
    }
    await page.getByRole('textbox', { name: 'Message' }).fill('line\n'.repeat(30));
    await expect(page.getByRole('button', { name: 'Submit' })).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  });

  test(`code, selected history and reply actions fit at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 812 });
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
        writeText: async () => { throw new Error('Clipboard unavailable'); },
      } });
    });
    await page.goto('/');
    await page.getByRole('textbox', { name: 'Message' }).fill('Python code example');
    await page.getByRole('button', { name: 'Submit' }).click();
    const copy = page.getByRole('button', { name: 'Copy code' });
    await expect(copy).toBeVisible();
    await expect(page.getByRole('button', { name: 'Regenerate' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await copy.click();
    await expect(page.getByRole('alert').filter({ hasText: 'Could not copy.' })).toBeVisible();
    if (width < 1024) await page.getByRole('button', { name: 'Open chat navigation' }).click();
    const chip = page.getByRole('navigation', { name: 'Chat history' }).getByRole('button', { name: 'Python code example', exact: true });
    await expect(chip).toHaveAttribute('aria-current', 'true');
  });
}
