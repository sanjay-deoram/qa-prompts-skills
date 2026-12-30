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

The function now uses the time zone of the computer it runs on. For everyone west of Greenwich, `2026-03-01T00:00:00Z` becomes `2026-02-28`.

| Used by | What users would notice | Existing test | Missing test |
|---|---|---|---|
| `draft-list.ts:18` | The due date is a day early | `draft-list.spec.ts` checks the date, but passes in CI | The time zone test below |
| `draft-filter.ts:31`, sent to the API as `from` | The list contains drafts from the wrong day | None | `/qa-mock`: choose a day and check the `from` parameter of the request |
| `export-csv.ts:12` | Wrong dates in files that customers import elsewhere | None | Covered by the time zone test |

**Why the existing tests stay green:** CI computers usually run in UTC, where the old and the new code give the same result. The tests fail only on a laptop in Toronto or New York.

## What to do

1. **Add now** with `/qa-unit`, in `format-date.spec.ts`:

   ```ts
   afterEach(() => void vi.unstubAllEnvs());

   it.each(['America/Toronto', 'Asia/Tokyo'])('keeps the calendar day in %s', timeZone => {
     vi.stubEnv('TZ', timeZone);
     expect(formatDate('2026-03-01T00:00:00Z')).toBe('2026-03-01');
   });
   ```

2. **Run now:** the whole frontend suite, because the function is shared.
3. **Ask:** should a due date follow the user's time zone? If so, the change may be right and the tests need new expected values. The product owner decides.
4. **Can wait:** the browser tests. They wouldn't show anything that the unit test doesn't.

**What the diff doesn't show:** whether other repositories use this shared code.

## Was the prediction right?

Yes. The test was run with Vitest 4 and 5. With the new code and `TZ=UTC` it failed for Toronto only: `expected '2026-02-28' to be '2026-03-01'`. With the old code every test passed.

Vitest's `threads` pool ignores a changed `TZ`, so the faulty code passes there. If the project uses that pool, start the run with `TZ=America/Toronto` instead.
