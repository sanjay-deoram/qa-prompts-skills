import { test as base, expect, request, type Page } from '@playwright/test';
import { signedInAs, type Role } from './accounts.ts';

export { expect };

export interface Draft {
  id: string;
  quantity: number;
  version: number;
}

interface Fixtures {
  /** A stored draft with the quantity 10. It belongs to this test alone and is deleted afterwards. */
  draft: Draft;
  /** Opens a browser window of its own for someone with this role. */
  openAs: (role: Role) => Promise<Page>;
}

export const test = base.extend<Fixtures>({
  draft: async ({ baseURL }, use) => {
    const api = await request.newContext({ baseURL, storageState: signedInAs('editor') });
    const created = await api.post('/api/drafts', { data: { quantity: 10 } });
    expect(created.status(), 'create the draft for the test').toBe(201);
    const draft = (await created.json()) as Draft;

    await use(draft);

    const deleted = await api.delete(`/api/drafts/${draft.id}`);
    expect(deleted.status(), 'delete the draft of the test').toBe(204);
    await api.dispose();
  },

  openAs: async ({ browser }, use) => {
    const windows: Page[] = [];
    await use(async role => {
      const page = await browser.newPage({ storageState: signedInAs(role) });
      windows.push(page);
      return page;
    });
    for (const page of windows) await page.close();
  },
});
