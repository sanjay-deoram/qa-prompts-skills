import { expect, test as base } from '@playwright/test';
export { expect };

type Draft = { id: string; quantity: number; version: number };

export const test = base.extend<{ draft: Draft }>({
  // Every test gets its own draft, so tests can run in parallel. It is removed even if the test fails.
  draft: async ({ request }, use) => {
    const response = await request.post('/api/drafts', { data: { quantity: 10 } });
    await expect(response, 'create a draft').toBeOK();
    const draft: Draft = await response.json();
    await use(draft);
    await request.delete(`/api/drafts/${draft.id}`);
  },

  page: async ({ page, draft }, use) => {
    await page.goto(`/drafts/${draft.id}`);
    await use(page);
  },
});
