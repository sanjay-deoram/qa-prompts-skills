// spec: specs/saving-a-draft.plan.md
// seed: tests/seed.spec.ts
import { expect, test } from '../fixtures';

test.describe('Saving a draft', () => {
  test('DRAFT_E2E_03 saves with keyboard only', { tag: '@smoke' }, async ({ page }) => {
    const quantity = page.getByRole('spinbutton', { name: 'Quantity' });
    await expect(quantity).toHaveValue('10');

    // 1. Press Tab to reach the quantity and type 12
    await page.keyboard.press('Tab');
    await expect(quantity).toBeFocused();
    await page.keyboard.type('12');

    // 2. Press Tab, then Enter
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('status')).toHaveText('Saved');

    // 3. Reload the page
    await page.reload();
    await expect(quantity).toHaveValue('12');
  });
});
