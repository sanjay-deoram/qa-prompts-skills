# Example: eleven faults that no test noticed

```text
/qa-mutation Would the tests of web/src/app/drafts/draft-page.ts notice a fault?
Add the tests that are worth it.
```

The page is in `examples/drafts` in this kit's repository. At this point it had five passing tests: what the page says after a failed save, a double click, an invalid quantity, and what a reader sees.

## Before

`npx stryker run --mutate src/app/drafts/draft-page.ts --logLevel error` took 25 seconds. Then `survivors.mjs` printed:

```text
77% of 47 faults were caught. 11 survived, 0 are in code that no test runs.

  77%  src/app/drafts/draft-page.ts  (11 of 47 open)

No test noticed, conditions first:
  src/app/drafts/draft-page.ts:24  true  ->  false
  src/app/drafts/draft-page.ts:33  !id  ->  false
  src/app/drafts/draft-page.ts:42  this.quantity.invalid || this.saving()  ->  this.quantity.invalid && this.saving()
  src/app/drafts/draft-page.ts:42  this.quantity.invalid || this.saving()  ->  false
  src/app/drafts/draft-page.ts:48  draft  ->  true
  src/app/drafts/draft-page.ts:36  } catch {  ->  {}
  src/app/drafts/draft-page.ts:51  } else {  ->  {}
  src/app/drafts/draft-page.ts:21  ''  ->  "Stryker was here!"
  src/app/drafts/draft-page.ts:37  "The draft can't be shown. Try again later."  ->  ""
  src/app/drafts/draft-page.ts:53  ['/drafts', created.id]  ->  []
  src/app/drafts/draft-page.ts:53  '/drafts'  ->  ""
```

## What the faults mean

| Lines | What a user would notice | Decision |
|---|---|---|
| 33, 48, 51, 53 | Creating a new draft doesn't work at all. Every test opened a draft that already existed. | One new test, `DRAFT_UI_05` |
| 36, 37 | A draft can't be loaded, and the page says nothing | One new test, `DRAFT_UI_06` |
| 21 | A message appears before anybody has done anything | One more line in `DRAFT_UI_02` |
| 42, twice | Nothing. The Save button is already disabled in both situations, and the browser then doesn't send the form. | Left: a second lock behind the first one |
| 24 | Nothing. The page never resets the field. | Left: no effect |

The most important finding is the first one. The tests looked complete, but nobody had tested how a draft is created.

```ts
  it('DRAFT_UI_05 creates a draft and opens it under its own address', async () => {
    const page = await openPage('/drafts/new', { role: 'editor' });
    await page.type('Quantity', '5');

    await page.click('Save');
    const create = page.server.expectOne({ method: 'POST', url: '/api/drafts' });
    expect(create.request.body).toEqual({ quantity: 5 });
    create.flush({ id: 'd2', quantity: 5, version: 1 }, { status: 201, statusText: 'Created' });
    await page.settle();

    page.server.expectOne('/api/drafts/d2').flush({ id: 'd2', quantity: 5, version: 1 });
    await page.settle();
    expect(page.address()).toBe('/drafts/d2');
    expect(page.field('Quantity')?.value).toBe('5');
  });
```

## After

The same command:

```text
94% of 47 faults were caught. 3 survived, 0 are in code that no test runs.
```

The three that are left are the ones with a reason above. The rule `QuantityPolicy.cs` was checked with `dotnet stryker --mutate "**/QuantityPolicy.cs" --output StrykerOutput` and needed no new test: all 6 faults were caught.

**One question for the product owner** came from a run over the whole application, in `session.ts`: when the check of the sign-in fails because the server has a problem, people see an empty page. Nobody has decided what they should see. This is now in the backlog.
