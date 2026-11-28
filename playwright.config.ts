import fs from 'node:fs';
import { defineConfig } from '@playwright/test';

const PREINSTALLED_CHROMIUM_SHELL =
  '/ms-playwright/chrome-headless-shell-linux64/chrome-headless-shell';

const executablePath = fs.existsSync(PREINSTALLED_CHROMIUM_SHELL)
  ? PREINSTALLED_CHROMIUM_SHELL
  : undefined;

const E2E_PORT = 3100;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  timeout: 30_000,
  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
  ],
  use: {
    baseURL: `http://127.0.0.1:${E2E_PORT}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    launchOptions: executablePath ? { executablePath } : undefined,
  },
  projects: [
    {
      name: 'chromium-desktop',
      use: {
        browserName: 'chromium',
        viewport: { width: 1440, height: 900 },
      },
    },
    {
      name: 'chromium-tablet',
      use: {
        browserName: 'chromium',
        viewport: { width: 768, height: 1024 },
      },
    },
    {
      name: 'chromium-mobile',
      use: {
        browserName: 'chromium',
        viewport: { width: 375, height: 667 },
      },
    },
  ],
  webServer: {
    command: 'npx tsx server.ts',
    env: {
      NODE_ENV: 'production',
      PORT: String(E2E_PORT),
    },
    url: `http://127.0.0.1:${E2E_PORT}/api/health`,
    reuseExistingServer: false,
    timeout: 20_000,
  },
});
