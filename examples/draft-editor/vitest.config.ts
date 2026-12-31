import { defineConfig } from 'vitest/config';

// The tests in the folder "tests" belong to Playwright.
export default defineConfig({ test: { include: ['*.spec.ts'] } });
