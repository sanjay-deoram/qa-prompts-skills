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
    baseURL: deployed ?? 'http://localhost:4200',
    actionTimeout: 10_000, // Without it, a wrong locator waits until the whole test times out.
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'sign-in', testMatch: 'sign-in.setup.ts' },
    { name: 'chromium', use: devices['Desktop Chrome'], dependencies: ['sign-in'] },
  ],
  webServer: deployed
    ? undefined
    : [
        {
          name: 'api',
          command: 'dotnet run --project ../src/Drafts.Api -- --migrate && dotnet run --no-build --project ../src/Drafts.Api',
          url: 'http://localhost:5080/health',
          timeout: 120_000,
          reuseExistingServer: !ci,
        },
        {
          name: 'web',
          command: 'npm start -- --configuration production',
          cwd: '../web',
          url: 'http://localhost:4200',
          timeout: 120_000,
          reuseExistingServer: !ci,
        },
      ],
});
