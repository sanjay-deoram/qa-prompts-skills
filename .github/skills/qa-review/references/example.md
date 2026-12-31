# Example: a test that passes but proves little

```text
/qa-review Would tests/conflict.spec.ts catch it if a refused save lost the user's work?
Don't change anything.
```

**Requirement:** a save based on an old version is refused, and nobody's work may be lost.

`tests/conflict.spec.ts`:

```ts
1  import { expect, test } from './fixtures';
2
3  test('conflict works', async ({ page, draft, request }) => {
4    await request.put(`/api/drafts/${draft.id}`, { data: { quantity: 11, version: 1 } });
5    await page.locator('#quantity').fill('12');
6    await page.locator('button').click();
7    await page.waitForTimeout(1000);
8    expect(await page.getByRole('alert').isVisible()).toBe(true);
9  });
```

## Findings

1. **High, line 8: lost input would go unnoticed.** The test checks only that a message appears. If the page also cleared the field, the user's 12 would be gone and the test would still pass. Add `await expect(quantity).toHaveValue('12')`.
2. **High, line 8: an overwritten draft would go unnoticed.** The server could answer "refused" and store 12 anyway. Read the draft again through the API and expect 11.
3. **Medium, line 8: any alert would do.** "Not saved. Try again." would pass as well. Use `toHaveText('Someone else changed this draft')`.
4. **Medium, line 7: a fixed wait.** It costs a second in every run and still fails on a slow machine. Remove it. `await expect(...)` waits by itself, but `isVisible()` doesn't.
5. **Medium, line 4: the first save isn't checked.** If it failed, the test would blame the page. Add `await expect(response).toBeOK()`.
6. **Low, lines 5 and 6: locators tied to the markup.** A second button would break the test. Use `getByRole('button', { name: 'Save' })` and `getByRole('spinbutton', { name: 'Quantity' })`.
7. **Low, line 3: the name doesn't say what must be true.** Suggestion: "keeps typed quantity when save is refused", with the case ID in front.

**Checked:** the test, its fixtures, the page and the API code. **Not seen:** a test report.

**Recommendation:** ready after findings 1 and 2 are fixed. Without them the test would pass while the requirement is broken.

## Was the review right?

Yes. This test was run in the practice application, `examples/draft-editor`. It passed on the correct version, with `BUG=lost-input` and with `BUG=silent-overwrite`. The improved test, `tests/saving/keeps-typed-quantity-when-save-is-refused.spec.ts`, fails with either fault.
