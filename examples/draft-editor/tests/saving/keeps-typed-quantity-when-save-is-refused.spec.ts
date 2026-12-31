// spec: specs/saving-a-draft.plan.md
// seed: tests/seed.spec.ts
import { expect, test } from '../fixtures';

test.describe('Saving a draft', () => {
  test('DRAFT_E2E_01 keeps typed quantity when save is refused', async ({ page, draft, request }) => {
    const quantity = page.getByRole('spinbutton', { name: 'Quantity' });
    await expect(quantity).toHaveValue('10');

    // 1. Someone else saves a quantity of 11
    const other = await request.put(`/api/drafts/${draft.id}`, { data: { quantity: 11, version: draft.version } });
    await expect(other).toBeOK();

    // 2. Type 12 and select Save
    await quantity.fill('12');
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByRole('alert')).toHaveText('Someone else changed this draft');
    await expect(quantity).toHaveValue('12');

    // 3. Read the stored draft
    const stored = await request.get(`/api/drafts/${draft.id}`);
    expect(await stored.json()).toMatchObject({ quantity: 11 });
  });
});
