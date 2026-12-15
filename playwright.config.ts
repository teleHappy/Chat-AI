import { defineConfig, devices } from '@playwright/test';

const url = 'http://127.0.0.1:3100';
export default defineConfig({
  testDir: './tests/e2e',
  use: { baseURL: url, trace: 'retain-on-failure' },
  workers: 2,
  projects: [
    { name: 'chromium', use: devices['Desktop Chrome'] },
    { name: 'firefox', use: devices['Desktop Firefox'] },
    { name: 'webkit', use: devices['Desktop Safari'] },
  ],
  webServer: {
    command: 'npm run dev -- --hostname 127.0.0.1 --port 3100',
    url,
    timeout: 120000,
    env: { CHAT_RESPONSE_MODE: 'fixture', NEXT_TELEMETRY_DISABLED: '1' },
  },
});
