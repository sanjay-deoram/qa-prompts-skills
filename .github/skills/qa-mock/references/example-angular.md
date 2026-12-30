# Example: a refused save and an accepted one in Angular

Checked on Angular 22.3 with Vitest 5.1, and on Angular 21.2 with Vitest 4.1.

The requirement: if someone else has changed the draft, the API answers 409 with `{"code":"version_conflict"}`. The user sees a message and keeps what they typed. One click sends one request.

```text
/qa-mock Test our Angular draft editor when a save is refused with a 409.
The user must see a message and keep what they typed. Also test a normal save.
```

`draft-editor.ts` is the code under test:

```ts
import { HttpClient } from '@angular/common/http';
import { Component, inject, input, linkedSignal, signal } from '@angular/core';

type Draft = { id: string; quantity: number; version: number };

@Component({
  selector: 'app-draft-editor',
  template: `
    <form (submit)="$event.preventDefault(); save()">
      <label for="quantity">Quantity</label>
      <input #field id="quantity" type="number" [value]="quantity()"
        (input)="quantity.set(field.valueAsNumber)" />
      <button type="submit" [disabled]="state() === 'saving'">Save</button>
      @switch (state()) {
        @case ('saved') { <p role="status">Saved</p> }
        @case ('conflict') { <p role="alert">Someone else changed this draft</p> }
        @case ('failed') { <p role="alert">Not saved. Try again.</p> }
      }
    </form>
  `,
})
export class DraftEditor {
  readonly draft = input.required<Draft>();
  protected readonly quantity = linkedSignal(() => this.draft().quantity);
  protected readonly state = signal<'idle' | 'saving' | 'saved' | 'conflict' | 'failed'>('idle');
  private readonly version = linkedSignal(() => this.draft().version);
  private readonly http = inject(HttpClient);

  protected save() {
    this.state.set('saving');
    const body = { quantity: this.quantity(), version: this.version() };
    this.http.put<Draft>(`/api/drafts/${this.draft().id}`, body).subscribe({
      next: saved => {
        this.version.set(saved.version); // The next save has to send the new version.
        this.state.set('saved');
      },
      error: error => this.state.set(error.status === 409 ? 'conflict' : 'failed'),
    });
  }
}
```

`draft-editor.spec.ts`:

```ts
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DraftEditor } from './draft-editor';

describe('DraftEditor saving', () => {
  const put = { method: 'PUT', url: '/api/drafts/d1' };
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  async function openDraft() {
    const fixture = TestBed.createComponent(DraftEditor);
    fixture.componentRef.setInput('draft', { id: 'd1', quantity: 10, version: 7 });
    await fixture.whenStable();
    const page: HTMLElement = fixture.nativeElement;
    const input = page.querySelector('input')!;
    const save = page.querySelector('button')!;
    return {
      input,
      save,
      message: () => page.querySelector('[role=alert], [role=status]')?.textContent ?? '',
      settle: () => fixture.whenStable(),
      async type(value: string) {
        input.value = value;
        input.dispatchEvent(new Event('input'));
        await fixture.whenStable();
      },
    };
  }

  it('DRAFT_UI_01 keeps the typed quantity when the save is refused', async () => {
    const editor = await openDraft();
    await editor.type('12');

    editor.save.click();
    const request = http.expectOne(put);
    expect(request.request.body).toStrictEqual({ quantity: 12, version: 7 });

    // A second click while the first save is still running must not send another request.
    await editor.settle();
    expect(editor.save.disabled).toBe(true);
    editor.save.click();
    http.expectNone(put);

    request.flush({ code: 'version_conflict' }, { status: 409, statusText: 'Conflict' });
    await editor.settle();
    expect(editor.message()).toBe('Someone else changed this draft');
    expect(editor.input.value).toBe('12');
  });

  it('DRAFT_UI_02 confirms an accepted save and uses its new version for the next one', async () => {
    const editor = await openDraft();
    await editor.type('11');

    editor.save.click();
    http.expectOne(put).flush({ id: 'd1', quantity: 11, version: 8 });
    await editor.settle();
    expect(editor.message()).toBe('Saved');

    await editor.type('12');
    editor.save.click();
    const next = http.expectOne(put);
    expect(next.request.body).toStrictEqual({ quantity: 12, version: 8 });
    next.flush({ id: 'd1', quantity: 12, version: 9 });
  });
});
```

## Run

```sh
npx ng test --watch=false --include="**/draft-editor.spec.ts"
```

Expect two passed tests.

## Check that the tests work

Each of these faults made the named test fail:

| Fault | Failing test and message |
|---|---|
| A 409 resets the field to the old quantity | `DRAFT_UI_01`: expected '10' to be '12' |
| The button stays enabled during a save | `DRAFT_UI_01`: expected false to be true |
| The version isn't sent | Both. `DRAFT_UI_01`: expected { quantity: 12 } to strictly equal { quantity: 12, version: 7 } |
| A successful save shows the conflict message | `DRAFT_UI_02`: expected 'Someone else changed this draft' to be 'Saved' |
| The new version is ignored after a save | `DRAFT_UI_02`: expected { quantity: 12, version: 7 } to strictly equal { quantity: 12, version: 8 } |

The mock answers 409 because the test tells it to. `/qa-api` has to prove that the server refuses the save and stores nothing.
