import { expect, test } from '../fixtures.ts';
import { DraftPage } from '../pages/draft-page.ts';

test.describe('Drafts', { tag: '@regression' }, () => {
  test('DRAFT_E2E_01 the second of two people who save learns that the draft has changed', async ({ openAs, draft }) => {
    const first = new DraftPage(await openAs('editor'));
    const second = new DraftPage(await openAs('editor'));
    await first.open(draft.id);
    await second.open(draft.id);
    await expect(first.quantity).toHaveValue('10');
    await expect(second.quantity).toHaveValue('10');

    await first.saveQuantity(11);
    await expect(first.status).toHaveText('Saved');
    await second.saveQuantity(12);

    await expect(second.alert).toContainText('Someone else changed this draft');
    await expect(second.quantity).toHaveValue('12');
    await first.open(draft.id);
    await expect(first.quantity).toHaveValue('11');
  });

  test('DRAFT_E2E_03 an editor changes a draft with the keyboard alone and finds it after a reload', async ({ openAs, draft }) => {
    const page = await openAs('editor');
    const editor = new DraftPage(page);
    await editor.open(draft.id);
    await expect(editor.quantity).toHaveValue('10');

    await page.keyboard.press('Tab');
    await expect(editor.quantity).toBeFocused();
    await page.keyboard.press('ControlOrMeta+A');
    await page.keyboard.type('12');
    await page.keyboard.press('Tab');
    await expect(editor.save).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(editor.status).toHaveText('Saved');

    await page.reload();
    await expect(editor.quantity).toHaveValue('12');
  });

  test('DRAFT_E2E_04 a reader sees a draft but cannot change it', async ({ openAs, draft }) => {
    const page = await openAs('reader');
    const reader = new DraftPage(page);
    await reader.open(draft.id);

    await expect(page.getByText('Quantity: 10')).toBeVisible();
    await expect(reader.save).toBeHidden();
  });
});
