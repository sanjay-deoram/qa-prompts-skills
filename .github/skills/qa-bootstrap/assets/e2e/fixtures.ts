import { test as base, expect, type Page } from '@playwright/test';
import { signedInAs, type Role } from './accounts.ts';

export { expect };

interface Fixtures {
  /** Opens a browser window of its own for someone with this role. */
  openAs: (role: Role) => Promise<Page>;
}

export const test = base.extend<Fixtures>({
  openAs: async ({ browser }, use) => {
    const windows: Page[] = [];
    await use(async role => {
      const page = await browser.newPage({ storageState: signedInAs(role) });
      windows.push(page);
      return page;
    });
    for (const page of windows) await page.close();
  },

  // Add a fixture for each kind of data that tests need. It creates the data for one test and removes it
  // afterwards, so tests can run at the same time. /qa-fixtures has an example.
});
