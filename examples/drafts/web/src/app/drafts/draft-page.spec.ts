import { describe, expect, it } from 'vitest';
import { openPage } from '../../testing/open-page';

const save = { method: 'PUT', url: '/api/drafts/d1' };

async function openDraft(role: 'editor' | 'reader') {
  const page = await openPage('/drafts/d1', { role });
  page.server.expectOne('/api/drafts/d1').flush({ id: 'd1', quantity: 10, version: 7 });
  await page.settle();
  return page;
}

describe('Draft page', () => {
  it.each([
    {
      reason: 'someone else changed the draft',
      answer: { status: 409, statusText: 'Conflict' },
      message: 'Not saved. Someone else changed this draft. Reload the page to see the change.',
    },
    {
      reason: 'the service is down',
      answer: { status: 503, statusText: 'Service Unavailable' },
      message: 'Not saved. Check your connection and try again.',
    },
  ])('DRAFT_UI_01 keeps what the user typed when $reason', async ({ answer, message }) => {
    const page = await openDraft('editor');
    await page.type('Quantity', '12');

    await page.click('Save');
    page.server.expectOne(save).flush(null, answer);
    await page.settle();
    expect(page.alerts()).toEqual([message]);
    expect(page.status()).toBe('');
    expect(page.field('Quantity')?.value).toBe('12');

    await page.click('Save');
    expect(page.alerts()).toEqual([]);
    page.server.expectOne(save).flush({ id: 'd1', quantity: 12, version: 8 });
    await page.settle();
    expect(page.status()).toBe('Saved');
  });

  it('DRAFT_UI_02 sends one save for a double click and uses the new version for the next one', async () => {
    const page = await openDraft('editor');
    expect(page.status()).toBe('');
    await page.type('Quantity', '11');

    await page.click('Save');
    expect(page.button('Save')?.disabled).toBe(true);
    await page.click('Save');
    const first = page.server.expectOne(save);
    expect(first.request.body).toEqual({ quantity: 11, version: 7 });
    expect(page.status()).toBe('');

    first.flush({ id: 'd1', quantity: 11, version: 8 });
    await page.settle();
    expect(page.status()).toBe('Saved');

    await page.type('Quantity', '12');
    await page.click('Save');
    const second = page.server.expectOne(save);
    expect(second.request.body).toEqual({ quantity: 12, version: 8 });
    second.flush({ id: 'd1', quantity: 12, version: 9 });
  });

  it('DRAFT_UI_03 explains an invalid quantity and recovers when it is corrected', async () => {
    const page = await openDraft('editor');
    expect(page.field('Quantity')?.value).toBe('10');
    expect(page.alerts()).toEqual([]);

    await page.type('Quantity', '0');
    expect(page.alerts()).toEqual(['Enter a quantity from 1 to 100']);
    expect(page.button('Save')?.disabled).toBe(true);

    await page.type('Quantity', '1');
    expect(page.alerts()).toEqual([]);
    expect(page.button('Save')?.disabled).toBe(false);
  });

  it('DRAFT_UI_04 shows a reader the quantity without a way to change it', async () => {
    const page = await openDraft('reader');

    expect(page.text()).toContain('Quantity: 10');
    expect(page.field('Quantity')).toBeNull();
    expect(page.button('Save')).toBeNull();
  });

  it('DRAFT_UI_05 creates a draft and opens it under its own address', async () => {
    const page = await openPage('/drafts/new', { role: 'editor' });
    await page.type('Quantity', '5');

    await page.click('Save');
    const create = page.server.expectOne({ method: 'POST', url: '/api/drafts' });
    expect(create.request.body).toEqual({ quantity: 5 });
    create.flush({ id: 'd2', quantity: 5, version: 1 }, { status: 201, statusText: 'Created' });
    await page.settle();

    page.server.expectOne('/api/drafts/d2').flush({ id: 'd2', quantity: 5, version: 1 });
    await page.settle();
    expect(page.address()).toBe('/drafts/d2');
    expect(page.field('Quantity')?.value).toBe('5');
  });

  it('DRAFT_UI_06 says when a draft cannot be shown', async () => {
    const page = await openPage('/drafts/d1', { role: 'editor' });

    page.server.expectOne('/api/drafts/d1').flush(null, { status: 503, statusText: 'Service Unavailable' });
    await page.settle();

    expect(page.alerts()).toEqual(["The draft can't be shown. Try again later."]);
  });
});
