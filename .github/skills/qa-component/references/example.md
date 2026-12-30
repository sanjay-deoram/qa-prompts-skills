# Example: a form and a guarded route in Angular

Checked on Angular 22.3 with Vitest 5.1, and on Angular 21.2 with Vitest 4.1. Both projects are zoneless and use `ng test`.

## A form

The requirement: a quantity outside 1 to 100 shows a message when the user leaves the field. Correcting it removes the message and lets the user save.

```text
/qa-component Test the quantity form. An invalid quantity shows a message
when the user leaves the field, and correcting it lets them save.
```

`quantity-form.ts` is the code under test:

```ts
import { Component } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';

@Component({
  selector: 'app-quantity-form',
  imports: [ReactiveFormsModule],
  template: `
    <label for="quantity">Quantity</label>
    <input id="quantity" type="number" [formControl]="quantity" />
    @if (quantity.touched && quantity.invalid) {
      <p role="alert">Enter a quantity from 1 to 100</p>
    }
    <button type="button" [disabled]="quantity.invalid">Save</button>
  `,
})
export class QuantityForm {
  protected readonly quantity = new FormControl(10, [
    Validators.required,
    Validators.min(1),
    Validators.max(100),
  ]);
}
```

`quantity-form.spec.ts`:

```ts
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { QuantityForm } from './quantity-form';

describe('QuantityForm', () => {
  it('DRAFT_UI_03 explains an invalid quantity and recovers when it is corrected', async () => {
    const fixture = TestBed.createComponent(QuantityForm);
    await fixture.whenStable();
    const page: HTMLElement = fixture.nativeElement;
    const input = page.querySelector('input')!;
    const save = page.querySelector('button')!;
    const alert = () => page.querySelector('[role=alert]')?.textContent ?? '';

    async function type(value: string) {
      input.value = value;
      input.dispatchEvent(new Event('input'));
      input.dispatchEvent(new Event('blur'));
      await fixture.whenStable();
    }

    expect(alert()).toBe('');
    expect(save.disabled).toBe(false);

    await type('0');
    expect(alert()).toBe('Enter a quantity from 1 to 100');
    expect(save.disabled).toBe(true);

    await type('1');
    expect(alert()).toBe('');
    expect(save.disabled).toBe(false);
  });
});
```

The test checks the state before, after the mistake and after the correction. Without the first check, a message that is always visible would pass.

## A guarded route

The requirement: a read-only user who opens the edit address lands on the draft page.

`draft.routes.ts` is the code under test:

```ts
import { Component, inject, Injectable, input } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';

@Injectable({ providedIn: 'root' })
export class Session {
  canEdit() {
    return true;
  }
}

const editorsOnly: CanActivateFn = route =>
  inject(Session).canEdit() || inject(Router).createUrlTree(['/drafts', route.params['id']]);

@Component({ selector: 'app-draft-page', template: `<h1>Draft {{ id() }}</h1>` })
class DraftPage {
  readonly id = input.required<string>();
}

@Component({ selector: 'app-draft-edit-page', template: `<h1>Edit draft {{ id() }}</h1>` })
class DraftEditPage {
  readonly id = input.required<string>();
}

export const draftRoutes: Routes = [
  { path: 'drafts/:id', component: DraftPage },
  { path: 'drafts/:id/edit', component: DraftEditPage, canActivate: [editorsOnly] },
];
```

`draft.routes.spec.ts`:

```ts
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { describe, expect, it } from 'vitest';
import { draftRoutes, Session } from './draft.routes';

describe('Draft edit route', () => {
  async function openEditorAs(user: { canEdit: boolean }) {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(draftRoutes, withComponentInputBinding()),
        { provide: Session, useValue: { canEdit: () => user.canEdit } },
      ],
    });
    const harness = await RouterTestingHarness.create('/drafts/d1/edit');
    return { url: TestBed.inject(Router).url, page: harness.routeNativeElement?.textContent };
  }

  it('DRAFT_UI_04 sends a read-only user to the draft page', async () => {
    expect(await openEditorAs({ canEdit: false })).toEqual({ url: '/drafts/d1', page: 'Draft d1' });
  });

  it('DRAFT_UI_05 lets an editor open the editor', async () => {
    expect(await openEditorAs({ canEdit: true })).toEqual({
      url: '/drafts/d1/edit',
      page: 'Edit draft d1',
    });
  });
});
```

The second test matters as much as the first. A guard that sends everyone away would pass a test for the read-only user alone.

## Run

```sh
npx ng test --watch=false --include="**/quantity-form.spec.ts" --include="**/draft.routes.spec.ts"
```

Expect three passed tests. For Karma, Jest or Nx, use the project's own command.

## Check that the tests work

Each of these faults made the named test fail:

| Fault | Failing test |
|---|---|
| `Validators.min(1)` removed | `DRAFT_UI_03` |
| The guard lets everyone in | `DRAFT_UI_04` |
| The guard sends everyone away | `DRAFT_UI_05` |
