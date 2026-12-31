# Work in the live page

Use Microsoft's Playwright CLI when the code and `error-context.md` don't tell you enough. Every answer stays in the chat, so ask for small parts of the page.

If `playwright-cli` isn't installed, `npx --no-install playwright cli` does the same with Playwright 1.59 or newer.

## Look at the page from inside a test

An existing test has already signed in and created its data. Stop it at the line that interests you:

```sh
PLAYWRIGHT_HTML_OPEN=never npx playwright test --grep DRAFT_E2E_04 --debug=cli
# - Run "playwright-cli attach tw-15cf3c" to attach to this test
```

This command keeps running, so start it in the background. Then use the name from its output in every command:

| Command | What you get |
|---|---|
| `playwright-cli attach tw-15cf3c` | The connection to the test |
| `playwright-cli -s=tw-15cf3c pause-at tests/drafts.spec.ts:47` | The test runs to this line and waits |
| `playwright-cli -s=tw-15cf3c find "Quantity"` | The part of the page around a text, with a `ref` for each element. This is the cheapest way to look. |
| `playwright-cli -s=tw-15cf3c snapshot e6` | One element and everything inside it. Without `e6` it is the whole page. |
| `playwright-cli -s=tw-15cf3c fill e4 12`, `click e5` | The action, and the line of code for the test |
| `playwright-cli -s=tw-15cf3c resume` | The test finishes, removes its data and stops the application |

- **Always end with `resume`.** If you kill the process, the application can keep running, and the next test run uses it.
- In PowerShell, put `$env:PLAYWRIGHT_HTML_OPEN = 'never'` on a line of its own, before the command.

## Write a whole scenario in the live page

Microsoft's own workflow plans, generates and heals tests this way: `playwright-cli` → `references/test-generation.md`. It needs a plan in `specs/` and a seed test, which opens the page. Use it for pages whose code you can't read. Two things are different here:

- **The requirement wins over the application.** Microsoft's guide lets you change the plan when the page behaves differently. Do that for wording and missing detail only.
- **Pause after the seed, not at its end.** `resume` runs the seed to its end, which closes the browser. Use `pause-at` with a line in the test body.

## Example: a refused save must keep the user's work

These files are in `examples/draft-editor` in this kit's repository, together with the application they test. You need Node.js 22.12 or newer:

```sh
cd examples/draft-editor
npm ci
npx playwright install chromium
npx playwright test
```

### 1. The plan

From `specs/saving-a-draft.plan.md`. The expected results come from the requirement.

```markdown
### 1. Saving a draft

**Seed:** `tests/seed.spec.ts`

#### 1.1. keeps-typed-quantity-when-save-is-refused

**Case ID:** DRAFT_E2E_01

**File:** `tests/saving/keeps-typed-quantity-when-save-is-refused.spec.ts`

**Steps:**
  1. Someone else saves a quantity of 11
  2. Type 12 and select Save
    - expect: the message "Someone else changed this draft" appears
    - expect: the field still shows 12
  3. Read the stored draft
    - expect: it still has the other person's quantity of 11
```

### 2. The seed test and its fixtures

`tests/fixtures.ts`:

```ts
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
```

`tests/seed.spec.ts`:

```ts
import { expect, test } from './fixtures';

// Planning and test generation start from here. The fixture opens a new draft.
test('seed', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Edit draft' })).toBeVisible();
});
```

### 3. Walk through the scenario in the live page

Start the seed test in the background and wait for the session name:

```sh
PLAYWRIGHT_HTML_OPEN=never npx playwright test tests/seed.spec.ts --debug=cli
# - Run "playwright-cli attach tw-1117db" to attach to this test
```

Then use that name in every command. The output is shortened.

```sh
playwright-cli attach tw-1117db
playwright-cli -s=tw-1117db pause-at tests/seed.spec.ts:5
# - Page URL: http://127.0.0.1:4300/drafts/ab4ff881
playwright-cli -s=tw-1117db snapshot
#   - spinbutton "Quantity" [required] [ref=e4]: "10"
#   - button "Save" [ref=e5]
playwright-cli -s=tw-1117db fill e4 12
# await page.getByRole('spinbutton', { name: 'Quantity' }).fill('12');
playwright-cli -s=tw-1117db click e5
# await page.getByRole('button', { name: 'Save' }).click();
playwright-cli -s=tw-1117db resume
```

Each action prints the code for the test. `resume` lets the seed test finish, so its draft is deleted and the application stops.

### 4. The test

`tests/saving/keeps-typed-quantity-when-save-is-refused.spec.ts`:

```ts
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
```

The other person saves through the API, because this test is about what the second user sees. The last step reads the stored draft, because a refusal on the screen doesn't prove that the server kept the first change.

### 5. Check that the test works

`npx playwright test tests/saving` reports `4 passed`: this test and the other scenarios of the plan. The application has faults that you can switch on. Two of them make this test fail:

| Start the tests with | Fault | Message |
|---|---|---|
| `BUG=lost-input` | A refused save clears what the user typed | `Expected: "12"`, `Received: "10"` |
| `BUG=silent-overwrite` | The server refuses the save but stores it anyway | `- "quantity": 11`, `+ "quantity": 12` |

For example, `BUG=lost-input npx playwright test`. In PowerShell, run `$env:BUG = 'lost-input'` first. Stop any copy of the application that is still running, or the tests will use that one.
