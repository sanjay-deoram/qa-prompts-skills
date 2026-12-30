import { expect, test } from './fixtures';

// Planning and test generation start from here. The fixture opens a new draft.
test('seed', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Edit draft' })).toBeVisible();
});
