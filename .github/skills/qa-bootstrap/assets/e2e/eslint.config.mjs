import playwright from 'eslint-plugin-playwright';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';

export default defineConfig(
  { ignores: ['node_modules/', 'playwright-report/', 'test-results/', '*.mjs'] },
  {
    files: ['**/*.ts'],
    extends: [tseslint.configs.base, playwright.configs['flat/recommended']],
    languageOptions: { parserOptions: { projectService: true } },
    rules: {
      // Without await, a check is never waited for and the test passes. This is the most common mistake.
      '@typescript-eslint/no-floating-promises': 'error',
      'playwright/no-wait-for-timeout': 'error',
      'playwright/no-force-option': 'error',
      'playwright/no-skipped-test': 'error',
    },
  },
);
