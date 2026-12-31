import { expect, test } from '../fixtures';

test.describe('Saving a draft through the API', () => {
  const limits = [
    { quantity: 0, status: 400, stored: 10 },
    { quantity: 1, status: 200, stored: 1 },
    { quantity: 100, status: 200, stored: 100 },
    { quantity: 101, status: 400, stored: 10 },
  ];

  for (const { quantity, status, stored } of limits) {
    test(`DRAFT_API_01 answers ${status} to a quantity of ${quantity}`, async ({ draft, request }) => {
      const saved = await request.put(`/api/drafts/${draft.id}`, { data: { quantity, version: draft.version } });
      expect(saved.status()).toBe(status);

      const read = await request.get(`/api/drafts/${draft.id}`);
      expect(await read.json()).toMatchObject({ quantity: stored });
    });
  }

  test('DRAFT_API_02 refuses a save based on an old version', async ({ draft, request }) => {
    const first = await request.put(`/api/drafts/${draft.id}`, { data: { quantity: 11, version: draft.version } });
    await expect(first).toBeOK();

    const second = await request.put(`/api/drafts/${draft.id}`, { data: { quantity: 12, version: draft.version } });
    expect(second.status()).toBe(409);
    expect(await second.json()).toEqual({ code: 'version_conflict' });

    // The answer alone doesn't prove what was stored.
    const read = await request.get(`/api/drafts/${draft.id}`);
    expect(await read.json()).toMatchObject({ quantity: 11, version: draft.version + 1 });
  });
});
