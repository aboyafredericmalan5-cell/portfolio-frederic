import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  workers: 1,
  fullyParallel: false,
  timeout: 45_000,
  use: { baseURL: 'http://127.0.0.1:5191', browserName: 'chromium', headless: true, trace: 'retain-on-failure' },
  webServer: [
    { command: 'node scripts/e2e-api.mjs', url: 'http://127.0.0.1:5011/api/health', timeout: 60_000, reuseExistingServer: false,
      gracefulShutdown: { signal: 'SIGTERM', timeout: 5_000 } },
    { command: 'npm run dev -- --host 127.0.0.1 --port 5191 --strictPort', url: 'http://127.0.0.1:5191', timeout: 60_000, reuseExistingServer: false,
      env: { API_PROXY_TARGET: 'http://127.0.0.1:5011' }, gracefulShutdown: { signal: 'SIGTERM', timeout: 5_000 } },
  ],
});
