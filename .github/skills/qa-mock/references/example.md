# Example: a refused save, a server that is down, and a double click in Angular

Checked on Angular 22.3 with Vitest 5.1. The files are in `examples/drafts/web` in this kit's repository.

The requirements: if a save fails, the user sees that nothing was saved and keeps what they typed. If somebody else changed the draft, the message says so. A double click saves once.

```text
/qa-mock Test web/src/app/drafts/draft-page.ts. After a 409 and after a 503 the typed quantity stays
and a message says that nothing was saved. A double click saves once.
```

The method that saves, from `src/app/drafts/draft-page.ts`:

```ts
  protected async save(): Promise<void> {
    if (this.quantity.invalid || this.saving()) return;
    this.saving.set(true);
    this.message.set('');
    this.error.set('');
    try {
      const draft = this.draft();
      if (draft) {
        this.show(await this.client.save(draft, this.quantity.value));
        this.message.set('Saved');
      } else {
        const created = await this.client.create(this.quantity.value);
        await this.router.navigate(['/drafts', created.id]);
      }
    } catch (error) {
      // What the user typed stays in the form in both cases.
      this.error.set(
        error instanceof HttpErrorResponse && error.status === 409
          ? 'Not saved. Someone else changed this draft. Reload the page to see the change.'
          : 'Not saved. Check your connection and try again.',
      );
    } finally {
      this.saving.set(false);
    }
  }
```

## The tests

They are in `src/app/drafts/draft-page.spec.ts`. `openDraft('editor')` opens the real page through its route and answers the first request with a draft that has the quantity 10 and the version 7. The example of `/qa-component` shows it, together with the helper `openPage`.

```ts
  it.each([
    {
      reason: 'someone else changed the draft',
      answer: { status: 409, statusText: 'Conflict' },
      message: 'Not saved. Someone else changed this draft. Reload the page to see the change.',
    },
    {
      reason: 'the service is down',
      answer: { status: 503, statusText: 'Service Unavailable' },
      message: 'Not saved. Check your connection and try again.',
    },
  ])('DRAFT_UI_01 keeps what the user typed when $reason', async ({ answer, message }) => {
    const page = await openDraft('editor');
    await page.type('Quantity', '12');

    await page.click('Save');
    page.server.expectOne(save).flush(null, answer);
    await page.settle();
    expect(page.alerts()).toEqual([message]);
    expect(page.status()).toBe('');
    expect(page.field('Quantity')?.value).toBe('12');

    await page.click('Save');
    expect(page.alerts()).toEqual([]);
    page.server.expectOne(save).flush({ id: 'd1', quantity: 12, version: 8 });
    await page.settle();
    expect(page.status()).toBe('Saved');
  });

  it('DRAFT_UI_02 sends one save for a double click and uses the new version for the next one', async () => {
    const page = await openDraft('editor');
    expect(page.status()).toBe('');
    await page.type('Quantity', '11');

    await page.click('Save');
    expect(page.button('Save')?.disabled).toBe(true);
    await page.click('Save');
    const first = page.server.expectOne(save);
    expect(first.request.body).toEqual({ quantity: 11, version: 7 });
    expect(page.status()).toBe('');

    first.flush({ id: 'd1', quantity: 11, version: 8 });
    await page.settle();
    expect(page.status()).toBe('Saved');

    await page.type('Quantity', '12');
    await page.click('Save');
    const second = page.server.expectOne(save);
    expect(second.request.body).toEqual({ quantity: 12, version: 8 });
    second.flush({ id: 'd1', quantity: 12, version: 9 });
  });
```

- Only the server is replaced. The page, its form, its guard and its service are real.
- The first test ends with a save that works. Without it, a page that always shows an error would pass.
- The second test leaves the first request open and clicks again. `openPage` checks at the end of every test that no request is left, so a second save would be reported.
- The second save must send the version from the first answer. Otherwise people are told that somebody else changed the draft, although it was they themselves.

## Run

```sh
npx ng test --watch=false --include="**/draft-page.spec.ts"
```

## Check that the tests work

Each of these faults made the named test fail:

| Fault | Failing test and message |
|---|---|
| A failed save resets the field | `DRAFT_UI_01`, both cases: `expected '1' to be '12'` |
| Every failed save is reported as somebody else's change | `DRAFT_UI_01`, only when the service is down |
| The old error stays on the page during the next try | `DRAFT_UI_01`, both cases: `expected [ Array(1) ] to deeply equal []` |
| The button stays enabled during a save | `DRAFT_UI_02`: `expected false to be true` |
| The new version is ignored after a save | `DRAFT_UI_02`: `expected { quantity: 12, version: 7 } to deeply equal { quantity: 12, version: 8 }` |

The mock answers 409 because the test tells it to. `/qa-api` has to prove that the server refuses the save and stores nothing.
