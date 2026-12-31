import { defineConfig, devices } from '@playwright/test';

// BASE_URL selects a deployed environment. Without it, Playwright starts the application by itself.
const deployed = process.env.BASE_URL;
const ci = !!process.env.CI;

export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  forbidOnly: ci,
  // A second attempt collects evidence. A test that needs it still fails the run.
  retries: ci ? 1 : 0,
  failOnFlakyTests: ci,
  reporter: ci ? [['line'], ['json'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: deployed ?? '__WebUrl__',
    actionTimeout: 10_000, // Without it, a wrong locator waits until the whole test times out.
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'sign-in', testMatch: 'sign-in.setup.ts' },
    { name: 'chromium', use: devices['Desktop Chrome'], dependencies: ['sign-in'] },
  ],
  // CHANGE: how your application starts, and an address that answers when it is ready
  webServer: deployed
    ? undefined
    : [
__Servers__
      ],
});
