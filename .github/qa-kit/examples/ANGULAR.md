# Angular · validate the editor and its HTTP client

Choose `qa-angular`. Start with [the Vitest quantity table](VITEST.md) for a pure validator on a Vitest target. Then exercise the editor through its real template.

```text
/qa-angular Implement tests for DraftEditor. An invalid quantity must show feedback on blur, and correcting it to 1 must allow saving. Identify the test project, runner and forms API first.
```

```text
/qa-http Implement tests for DraftEditor and its real client. Hold the PUT open, try a second click, then return 409. Check the retained quantity and alert. Include a 200 control. Run only the approved isolated target.
```

## Component and service with a simulated HTTP backend

Adapt this spec to [the fictional contract](SCENARIO.md). It assumes a standalone zoneless component, Angular TestBed initialized by the test target, Vitest, and a required `draft` input with no initial fetch. For this example the UI shows a “Draft changed” alert on conflict and a “Saved” status on success. Confirm your product's actual messages, markup, update trigger and provider chain first.

```ts
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { DraftEditor } from './draft-editor';

let http: HttpTestingController;
const put = { method: 'PUT', url: '/api/drafts/d1' };

beforeEach(() => {
  TestBed.configureTestingModule({
    imports: [DraftEditor],
    providers: [provideHttpClient(), provideHttpClientTesting()],
  });
  http = TestBed.inject(HttpTestingController);
});
afterEach(() => http.verify());

async function editQuantity(value: string) {
  const fixture = TestBed.createComponent(DraftEditor);
  fixture.componentRef.setInput('draft', { id: 'd1', quantity: 10, version: 7 });
  await fixture.whenStable();

  const root: HTMLElement = fixture.nativeElement;
  const input = () => root.querySelector<HTMLInputElement>('input[name=quantity]')!;
  const save = () => root.querySelector<HTMLButtonElement>('button[type=submit]')!;
  expect(input().value).toBe('10');
  input().value = value;
  input().dispatchEvent(new Event('input', { bubbles: true }));
  await fixture.whenStable();
  expect(save().disabled).toBe(false);
  http.expectNone(put);
  return { fixture, root, input, save };
}

it('DRAFT_UI_01 keeps the unsaved quantity after a stale save', async () => {
  const { fixture, root, input, save } = await editQuantity('12');
  expect(root.querySelector('[role=alert]')).toBeNull();
  save().click();
  const request = http.expectOne(put);
  expect(request.request.body).toStrictEqual({ quantity: 12, version: 7 });

  await fixture.whenStable();
  expect(save().disabled).toBe(true);
  save().click();
  await fixture.whenStable();
  http.expectNone(put);

  request.flush({ code: 'version_conflict' }, { status: 409, statusText: 'Conflict' });
  await fixture.whenStable();
  expect(root.querySelector('[role=alert]')?.textContent ?? '').toContain('Draft changed');
  expect(root.querySelector('[role=status]')?.textContent?.trim()).not.toBe('Saved');
  expect(input().value).toBe('12');
  http.expectNone(put);
});

it('DRAFT_UI_02 confirms an accepted save without a conflict', async () => {
  const { fixture, root, save } = await editQuantity('11');
  save().click();
  const request = http.expectOne(put);
  expect(request.request.body).toStrictEqual({ quantity: 11, version: 7 });
  expect(root.querySelector('[role=status]')?.textContent?.trim()).not.toBe('Saved');
  request.flush({ id: 'd1', quantity: 11, version: 8 });
  await fixture.whenStable();
  expect(root.querySelector('[role=status]')?.textContent?.trim()).toBe('Saved');
  expect(root.querySelector('[role=alert]')).toBeNull();
});
```

For blur-based forms, dispatch the blur event after editing. Include the relevant interceptors in `provideHttpClient(...)` before the test backend. The example assumes the held test request does not block Angular stability. If an application tracks additional pending tasks, separate the pending UI test with a controlled collaborator and test the client independently.

## Check discovery and execution

For a current [Angular CLI unit-test builder](https://angular.dev/cli/test) with project `portal`, source root `src` and spec `src/app/draft-editor.spec.ts`, the following commands use the project's local CLI on PATH. Verify the installed builder accepts the options. For other builders use their configured equivalents.

```sh
ng test portal --list-tests --include=app/draft-editor.spec.ts
ng test portal --watch=false --include=app/draft-editor.spec.ts --reporters=verbose
ng test portal --watch=false
```

The first command lists files only. Verify that both named cases execute. A client showing a conflict for every response fails the success case. A client silently sending another PUT can pass an alert-only check but fails the request checks. If retries are scheduled, advance a controlled clock through the specified window before checking again.

The disabled button demonstrates one UI interaction. Verify keyboard submission, focus and actual visibility in a browser. Verify persistence and idempotency with [API tests](DOTNET.md). See [Angular's component scenarios](https://angular.dev/guide/testing/components-scenarios) and [HTTP testing guide](https://angular.dev/guide/http/testing).

## Reproduce in a disposable Angular project

The two cases above were checked with Node 24.24.0 on Angular 21.2.28 with Vitest 4.1.12 and Angular 22.3.4 with Vitest 5.1.2. Use your project’s approved versions.

<details>
<summary>Optional training component for teams without a DraftEditor</summary>

Use an approved, empty, zoneless Angular CLI training project. Save the spec above as `src/app/draft-editor.spec.ts` and this fixture as `src/app/draft-editor.ts`. Keep it outside the application under test. The example models one save attempt with a synthetic draft and relies on the test backend. Do not mount it in a live application.

```ts
import { HttpClient } from '@angular/common/http';
import { Component, inject, Injectable, input, linkedSignal, signal } from '@angular/core';

type Draft = { id: string; quantity: number; version: number };

@Injectable({ providedIn: 'root' })
class DraftClient {
  private readonly http = inject(HttpClient);

  save({ id, version }: Draft, quantity: number) {
    return this.http.put<Draft>(`/api/drafts/${id}`, { quantity, version });
  }
}

@Component({
  selector: 'app-draft-editor',
  standalone: true,
  template: `
    <form (submit)="$event.preventDefault(); submit()">
      <label>Quantity
        <input #field name="quantity" type="number" min="1" max="100" required
          [value]="quantity()" (input)="quantity.set(field.valueAsNumber)">
      </label>
      <button type="submit" [disabled]="state() !== 'idle'">Save</button>
      @switch (state()) {
        @case ('conflict') { <p role="alert">Draft changed</p> }
        @case ('error') { <p role="alert">Save failed</p> }
        @case ('saved') { <p role="status">Saved</p> }
      }
    </form>
  `,
})
export class DraftEditor {
  readonly draft = input.required<Draft>();
  protected readonly quantity = linkedSignal(() => this.draft().quantity);
  protected readonly state = signal<'idle' | 'saving' | 'saved' | 'conflict' | 'error'>('idle');
  private readonly client = inject(DraftClient);

  protected submit() {
    if (this.state() !== 'idle') return;
    this.state.set('saving');
    this.client.save(this.draft(), this.quantity()).subscribe({
      next: () => this.state.set('saved'),
      error: err => this.state.set(err.status === 409 ? 'conflict' : 'error'),
    });
  }
}
```

For a negative control in the disposable fixture, reset the quantity to 10 in the error handler. The retained-value assertion must fail. Restore the fixture and rerun both cases. This fixture covers the two HTTP scenarios only. The separate form-validation prompt above needs a project that implements those feedback requirements.

</details>
