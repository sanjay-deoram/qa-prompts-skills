# Example: a small change that moves dates by a day

```text
/qa-regression Review the attached diff of the shared date formatter.
Who else uses it, and what should we retest?
```

```diff
 // shared/format-date.ts
 export function formatDate(iso: string) {
-  return new Date(iso).toLocaleDateString('en-CA', { timeZone: 'UTC' });
+  return new Date(iso).toLocaleDateString('en-CA');
 }
```

## What it could break

The function now uses the time zone of the user's computer. For everyone west of Greenwich, `2026-03-01T00:00:00Z` becomes `2026-02-28`.

| Used by | What users would notice | Existing test | Missing test |
|---|---|---|---|
| `draft-list.ts:18` | The due date is a day early | `e2e/draft-list.spec.ts` checks the date, but passes in CI | The time zone test below |
| `draft-filter.ts:31`, sent to the API as `from` | The list contains drafts from the wrong day | None | `/qa-browser`: choose a day and check the `from` parameter of the request |
| `export-csv.ts:12` | Wrong dates in files that customers import elsewhere | None | `/qa-browser`: download the file and check a date |

**Why the existing test stays green:** CI computers usually run in UTC, where the old and the new code give the same result. The test fails only on a laptop in Toronto or New York.

## What to do

1. **Add now,** in `e2e/draft-list.spec.ts`. Playwright can give the browser any time zone:

   ```ts
   for (const timezoneId of ['America/Toronto', 'Asia/Tokyo']) {
     test.describe(`for a user in ${timezoneId}`, () => {
       test.use({ timezoneId });

       test('shows the due date that was saved', async ({ page }) => {
         await page.route('**/api/drafts', route => route.fulfill({ json: [{ id: 'd1', due: '2026-03-01T00:00:00Z' }] }));
         await page.goto('/drafts');
         await expect(page.getByRole('row', { name: 'd1' })).toContainText('2026-03-01');
       });
     });
   }
   ```

2. **Suggest to the developers:** a unit test of `formatDate` in two time zones. It is faster and protects all three places.
3. **Run now:** all browser tests, because the function is shared.
4. **Ask:** should a due date follow the user's time zone? If so, the change may be right and the tests need new expected values. The product owner decides.

**What the diff doesn't show:** whether other repositories use this shared code.

## Was the prediction right?

Yes. The test was run with Playwright 1.66 on a small page with both versions of the function, on a computer set to UTC:

| Code | Existing test | Toronto | Tokyo |
|---|---|---|---|
| Old | Passes | Passes | Passes |
| New | Passes | **Fails:** expected `2026-03-01`, received `2026-02-28` | Passes |
