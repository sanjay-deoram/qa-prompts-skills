# Example: a form, a role and a guarded route in Angular

Checked on Angular 22.3 with Vitest 5.1. The files are in `examples/drafts/web` in this kit's repository.

```text
/qa-component Test web/src/app/drafts/draft-page.ts. An invalid quantity shows a message
when the user leaves the field, and correcting it lets them save.
A reader sees the quantity but no way to change it.
```

The template, `src/app/drafts/draft-page.html`:

```html
<h1>{{ id() ? 'Draft' : 'New draft' }}</h1>
@if (canEdit()) {
  <form (submit)="$event.preventDefault(); save()">
    <label for="quantity">Quantity</label>
    <input id="quantity" type="number" [formControl]="quantity" aria-describedby="quantity-help" />
    <p id="quantity-help">
      @if (quantity.touched && quantity.invalid) {
        <span role="alert">Enter a quantity from 1 to 100</span>
      }
    </p>
    <button [disabled]="quantity.invalid || saving()">Save</button>
  </form>
} @else if (draft(); as draft) {
  <p>Quantity: {{ draft.quantity }}</p>
}
<p role="status">{{ message() }}</p>
@if (error(); as error) {
  <p role="alert">{{ error }}</p>
}
```

## The helpers

`src/testing/page.ts` comes from `/qa-bootstrap web`. Its `pageOf(fixture)` uses a component the way a person does: `type('Quantity', '0')`, `click('Save')`, `alerts()`, `status()`, `field()`, `button()`, `text()`. After every action it waits until Angular is done.

This page needs an address, a guard and a signed-in user. So the project has a second helper, `src/testing/open-page.ts`. It opens any address of the application with everything real except the server:

```ts
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { onTestFinished, vi } from 'vitest';
import { routes } from '../app/app.routes';
import { pageOf } from './page';

/**
 * Opens an address of the application with its real routes, guards, services and components.
 * Only the server is replaced: it knows this user, and the test answers every other request.
 */
export async function openPage(address: string, user: { role: 'editor' | 'reader' } | null) {
  TestBed.configureTestingModule({
    providers: [
      provideRouter(routes, withComponentInputBinding()),
      provideHttpClient(),
      provideHttpClientTesting(),
    ],
  });
  const server = TestBed.inject(HttpTestingController);
  // A request that the test didn't expect is a fault. Angular runs the test files of a project together,
  // so an afterEach() in this shared file would work for the first of them only.
  onTestFinished(() => server.verify());
  const app = await RouterTestingHarness.create();

  // The page opens only after the guard has its answer, so waiting for a stable page here would never end.
  const opened = app.navigateByUrl(address);
  const session = await vi.waitFor(() => server.expectOne({ method: 'GET', url: '/api/session' }));
  if (user) session.flush({ user: 'made-up', role: user.role });
  else session.flush(null, { status: 401, statusText: 'Unauthorized' });
  await opened;

  const page = pageOf(app.fixture);
  await page.settle();
  return { ...page, server, address: () => TestBed.inject(Router).url };
}
```

## The form and the role

`src/app/drafts/draft-page.spec.ts` starts like this:

```ts
import { describe, expect, it } from 'vitest';
import { openPage } from '../../testing/open-page';

const save = { method: 'PUT', url: '/api/drafts/d1' };

async function openDraft(role: 'editor' | 'reader') {
  const page = await openPage('/drafts/d1', { role });
  page.server.expectOne('/api/drafts/d1').flush({ id: 'd1', quantity: 10, version: 7 });
  await page.settle();
  return page;
}
```

Two of its tests:

```ts
  it('DRAFT_UI_03 explains an invalid quantity and recovers when it is corrected', async () => {
    const page = await openDraft('editor');
    expect(page.field('Quantity')?.value).toBe('10');
    expect(page.alerts()).toEqual([]);

    await page.type('Quantity', '0');
    expect(page.alerts()).toEqual(['Enter a quantity from 1 to 100']);
    expect(page.button('Save')?.disabled).toBe(true);

    await page.type('Quantity', '1');
    expect(page.alerts()).toEqual([]);
    expect(page.button('Save')?.disabled).toBe(false);
  });

  it('DRAFT_UI_04 shows a reader the quantity without a way to change it', async () => {
    const page = await openDraft('reader');

    expect(page.text()).toContain('Quantity: 10');
    expect(page.field('Quantity')).toBeNull();
    expect(page.button('Save')).toBeNull();
  });
```

The first test checks the page before, after the mistake and after the correction. Without the first check, a message that is always visible would pass.

## The guarded route

`src/app/session/signed-in.spec.ts` covers the way to the sign-in page and back:

```ts
  it('DRAFT_UI_07 asks for a sign-in and then opens the page that the user wanted', async () => {
    const page = await openPage('/drafts/d1', null);
    expect(page.address()).toBe('/sign-in?next=%2Fdrafts%2Fd1');

    await page.type('User name', 'made-up');
    await page.type('Password', 'made-up-password');
    await page.click('Sign in');
    const signIn = page.server.expectOne({ method: 'POST', url: '/api/session' });
    expect(signIn.request.body).toEqual({ user: 'made-up', password: 'made-up-password' });
    signIn.flush({ user: 'made-up', role: 'editor' });
    await page.settle();

    page.server.expectOne('/api/drafts/d1').flush({ id: 'd1', quantity: 10, version: 7 });
    await page.settle();
    expect(page.address()).toBe('/drafts/d1');
    expect(page.heading()).toBe('Draft');
  });
```

## Run

```sh
npx ng test --watch=false --include="**/draft-page.spec.ts"
```

For Karma, Jest or Nx, use the project's own command.

## Check that the tests work

Each of these faults made the named test fail:

| Fault | Failing test and message |
|---|---|
| `Validators.min(1)` removed | `DRAFT_UI_03`: `expected [] to deeply equal [ 'Enter a quantity from 1 to 100' ]` |
| The message stays after the correction | `DRAFT_UI_03`: `expected [ 'Enter a quantity from 1 to 100' ] to deeply equal []` |
| Everybody may edit | `DRAFT_UI_04`: `expected 'DraftQuantitySave' to contain 'Quantity: 10'` |
| The guard lets everyone in | `DRAFT_UI_07`: `expected '/drafts/d1' to be '/sign-in?next=%2Fdrafts%2Fd1'` |
| After the sign-in, the page opens the start page instead of the wanted one | `DRAFT_UI_07`: `Expected one matching request for criteria "Match URL: /api/drafts/d1", found none.` |

**Not shown:** that the server refuses a save by a reader. `/qa-api` has to test that, because a page can't protect anything.
