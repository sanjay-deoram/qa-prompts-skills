// spec: specs/saving-a-draft.plan.md
// seed: tests/seed.spec.ts
import { expect, test } from '../fixtures';

test.describe('Saving a draft', () => {
  test('DRAFT_E2E_02 says when draft was not saved', async ({ page }) => {
    const quantity = page.getByRole('spinbutton', { name: 'Quantity' });
    await expect(quantity).toHaveValue('10');

    // 1. The service is unavailable
    await page.route('**/api/drafts/*', route => route.fulfill({ status: 503 }));

    // 2. Type 12 and select Save
    await quantity.fill('12');
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByRole('alert')).toHaveText('Not saved. Try again.');
    await expect(quantity).toHaveValue('12');
  });
});
