# Example: is this deployment worth testing?

You can repeat this in `examples/draft-editor` in this kit's repository.

```text
/qa-smoke Choose the tests that must pass after every deployment of the draft editor,
tag them and run them.
```

## What has to work

| People must be able to | Test | |
|---|---|---|
| open a draft, change the quantity, save it and find it again later | `DRAFT_E2E_03` in `tests/saving/saves-with-keyboard-only.spec.ts` | Exists. Add the tag. |

One test is enough for this small application. It goes through the page, the API and the storage, and it creates and removes its own draft. A larger application has three to ten: one for signing in, one for searching, one for paying.

**Left out:** the limits, two people who edit the same draft, and the test with a mocked error. They are important, but they don't tell you whether the deployment worked.

## The change

```diff
-  test('DRAFT_E2E_03 saves with keyboard only', async ({ page }) => {
+  test('DRAFT_E2E_03 saves with keyboard only', { tag: '@smoke' }, async ({ page }) => {
```

## Run

Start the application in one terminal with `npm start`. It takes the place of the deployed one. In a second terminal:

```sh
BASE_URL=http://127.0.0.1:4300 npx playwright test --grep @smoke
```

In PowerShell, run `$env:BASE_URL = 'http://127.0.0.1:4300'` first.

```text
  1 passed (826ms)
```

**Go.** People can edit drafts.

## Would it notice a bad deployment?

| Try | Result |
|---|---|
| Stop the application | **No go:** `connect ECONNREFUSED 127.0.0.1:4300` |
| Start it with `BUG=flaky`, so that the first save is answered with 503 | **No go:** `Expected: "Saved"`, `element(s) not found`. With a retry it would have been green. |
| Start it with `BUG=wrong-limit`, so that 100 is refused | Still `1 passed`. That is right: `DRAFT_API_01` checks the limits before the merge. |

**Not checked:** whether the new build is really running, because this application doesn't report its version. If yours does, compare it first. The guide of `/qa-ci` has a script for that.

**Next step:** `/qa-ci Run the smoke tests after every deployment to our test environment. Show me the plan first.`
