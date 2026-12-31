# Example: two people, and a journey with the keyboard

Checked with Playwright 1.66. The files are in `examples/drafts/e2e` in this kit's repository.

```text
/qa-browser Two editors open the same draft and both save. The second one must see
that somebody else changed it and keep what they typed.
Also test the whole journey with the keyboard alone.
```

## The page object

It knows how to find and use the page. `web/src/app/drafts/draft-page.html` shows every label and role in it, so nobody had to open the page. `pages/draft-page.ts`:

```ts
import type { Locator, Page } from '@playwright/test';

/** Knows how to find and use the draft page. What must be true is checked in the tests. */
export class DraftPage {
  readonly quantity: Locator;
  readonly save: Locator;
  readonly status: Locator;
  readonly alert: Locator;

  constructor(private readonly page: Page) {
    this.quantity = page.getByRole('spinbutton', { name: 'Quantity' });
    this.save = page.getByRole('button', { name: 'Save' });
    this.status = page.getByRole('status');
    this.alert = page.getByRole('alert');
  }

  async open(id = 'new') {
    await this.page.goto(`/drafts/${id}`);
  }

  async saveQuantity(quantity: number) {
    await this.quantity.fill(String(quantity));
    await this.save.click();
  }
}
```

## The fixtures

`fixtures.ts` gives a test its own data, and windows that are already signed in:

```ts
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
```

The sign-in itself runs once before all tests, in `tests/sign-in.setup.ts` from `/qa-bootstrap`.

## The tests

`tests/drafts.spec.ts`:

```ts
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
```

- `DRAFT_E2E_01` checks three things: what the second person reads, what stays in the field, and what is stored. The page and the API can each be right and still not fit together.
- `DRAFT_E2E_03` uses no mouse. The reload proves that the quantity was really saved.
- `DRAFT_E2E_04` first waits until the quantity is visible. Without that line, "no Save button" would also be true for an empty page.

## Run

```sh
npx playwright test --grep "DRAFT_E2E_01|DRAFT_E2E_03"
```

Expect `4 passed`: the two tests and the two sign-ins. Playwright starts the API and the page by itself. The database has to run: `docker compose up --detach --wait db`.

## Check that the tests work

Each of these faults made the named test fail:

| Fault | Failing test and message |
|---|---|
| A refused save clears the field | `DRAFT_E2E_01`: `Expected: "12"`, `Received: "1"` |
| The API ignores the version | `DRAFT_E2E_01`: `Expected substring: "Someone else changed this draft"`, `element(s) not found` |
| The Save button can't be reached with the Tab key | `DRAFT_E2E_03`: `Expected: focused`, `Received: inactive` |
| Everybody may edit | `DRAFT_E2E_04`: `Expected: visible`, `element(s) not found` |
| The API renames a field, and the page doesn't | All three. No unit, integration or component test noticed this one. |
