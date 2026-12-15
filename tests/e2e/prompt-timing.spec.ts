import { expect, test } from '@playwright/test';

test('paints the prompt and waiting state before provider output', async ({ page }, testInfo) => {
  test.setTimeout(60_000);
  const count = testInfo.project.name === 'webkit' ? 6 : 7;
  const latencies: number[] = [];
  await page.goto('/');
  const main = page.getByRole('main');
  for (let i = 0; i < count; i++) {
    if (i > 0) await page.getByRole('button', { name: 'Start new chat' }).click();
    const typed = i % 2 === 0;
    const prompt = typed ? 'A short timing prompt' : 'Help me draft a clear and friendly email.';
    if (typed) await page.getByRole('textbox', { name: 'Message' }).fill(prompt);
    const submit = typed ? page.getByRole('button', { name: 'Submit' }) : page.getByRole('button', { name: /Draft email/ });
    await submit.evaluate((button, text) => {
      performance.clearMarks('chat-waiting');
      performance.clearMarks('chat-submit');
      button.addEventListener('click', () => {
        performance.mark('chat-submit');
        const observer = new MutationObserver(() => {
          if (!document.querySelector('.waiting-dots') ||
              ![...document.querySelectorAll('.prompt-bubble')].some(prompt => prompt.textContent === text)) return;
          observer.disconnect();
          requestAnimationFrame(() => {
            if (!document.querySelector('.draft-reply, .reply-markdown')) performance.mark('chat-waiting');
          });
        });
        observer.observe(document.querySelector('main')!, { childList: true, subtree: true });
      }, { once: true });
    }, prompt);
    await submit.click();
    await expect(main.getByText(/Here’s a starting point/)).toBeVisible();
    const elapsed = await page.evaluate(() => {
      const waiting = performance.getEntriesByName('chat-waiting', 'mark')[0];
      const start = performance.getEntriesByName('chat-submit', 'mark')[0];
      return waiting && start ? Math.round(waiting.startTime - start.startTime) : null;
    });
    expect(elapsed, 'waiting state must be rendered before the reply starts').not.toBeNull();
    if (elapsed !== null) latencies.push(elapsed);
  }
  expect(latencies.filter(value => value > 250).length).toBeLessThanOrEqual(1);
  console.log(`SC-001 ${testInfo.project.name}: ${latencies.join(', ')} ms`);
});
