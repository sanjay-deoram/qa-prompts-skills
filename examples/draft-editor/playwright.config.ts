import { defineConfig, devices } from '@playwright/test';

const ci = !!process.env.CI;

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: ci, // A forgotten test.only fails the run.
  retries: ci ? 1 : 0, // The retry shows whether a failure is flaky,
  failOnFlakyTests: ci, // but a test that needs it still fails the run.
  reporter: ci
    ? [['list'], ['html', { open: 'never' }], ['json', { outputFile: 'reports/results.json' }]]
    : 'list',
  use: {
    baseURL: 'http://127.0.0.1:4300',
    trace: 'retain-on-failure', // Keeps the trace of the attempt that failed, even if the retry passes.
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm start',
    url: 'http://127.0.0.1:4300',
    reuseExistingServer: !ci,
  },
});
