// spec: specs/saving-a-draft.plan.md
// seed: tests/seed.spec.ts
import type { Route } from '@playwright/test';
import { expect, test } from '../fixtures';

const failures = [
  { reason: 'the service is down', fail: (route: Route) => route.fulfill({ status: 503 }) },
  { reason: 'the connection is lost', fail: (route: Route) => route.abort() },
];

test.describe('Saving a draft', () => {
  for (const { reason, fail } of failures) {
    test(`DRAFT_E2E_02 says when draft was not saved because ${reason}`, async ({ page }) => {
      const quantity = page.getByRole('spinbutton', { name: 'Quantity' });
      await expect(quantity).toHaveValue('10');

      // 1. The service is down, or the connection is lost
      await page.route('**/api/drafts/*', fail);

      // 2. Type 12 and select Save
      await quantity.fill('12');
      await page.getByRole('button', { name: 'Save' }).click();
      await expect(page.getByRole('alert')).toHaveText('Not saved. Try again.');
      await expect(quantity).toHaveValue('12');
    });
  }
});
