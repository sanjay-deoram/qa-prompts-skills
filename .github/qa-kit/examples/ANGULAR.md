# Angular and Vitest

Select `qa-angular`. Start with `/qa-angular Implement the approved quantity boundaries. Find the actual public validator and test target first.` Then `/qa-http Implement the stale-save case using the real editor and HTTP service. Assert the request, visible conflict and retained value. Run only isolated local tests.`

The [example contract](SCENARIO.md) assumes a modern standalone component with a required draft input, one numeric input named quantity, a submit button and a role=alert error. The real client uses HttpClient, the component does not fetch its initial input, and the test target already initializes Angular TestBed. Substitute the real paths and public names. Confirm the DOM and request structure first.

## Unit

```ts
import { expect, it } from 'vitest';
import { isValidQuantity } from './quantity';

it.each([
  [0, false], [1, true], [100, true], [101, false], [2.5, false],
] as const)('quantity %s has validity %s', (value, expected) => {
  expect(isValidQuantity(value)).toBe(expected);
});
```

## Component plus real Angular client, HTTP replaced

```ts
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController, provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { DraftEditor } from './draft-editor';

let http: HttpTestingController;
beforeEach(() => {
  TestBed.configureTestingModule({
    imports: [DraftEditor],
    providers: [provideHttpClient(), provideHttpClientTesting()],
  });
  http = TestBed.inject(HttpTestingController);
});
afterEach(() => http.verify());

it('DRAFT_UI_01 keeps the unsaved quantity after a stale save', async () => {
  const fixture = TestBed.createComponent(DraftEditor);
  fixture.componentRef.setInput('draft', { id: 'd1', quantity: 10, version: 7 });
  await fixture.whenStable();
  const root: HTMLElement = fixture.nativeElement;
  const input = () => root.querySelector<HTMLInputElement>('input[name=quantity]')!;
  const save = () => root.querySelector<HTMLButtonElement>('button[type=submit]')!;
  expect(input().value).toBe('10');
  input().value = '12';
  input().dispatchEvent(new Event('input', { bubbles: true }));
  await fixture.whenStable();
  expect(save().disabled).toBe(false);
  save().click();
  const request = http.expectOne({ method: 'PUT', url: '/api/drafts/d1' });
  expect(request.request.body).toEqual({ quantity: 12, version: 7 });
  // Render the pending state before settling the request.
  fixture.detectChanges();
  expect(save().disabled).toBe(true);
  save().click();
  http.expectNone({ method: 'PUT', url: '/api/drafts/d1' });
  request.flush({ code: 'version_conflict' }, { status: 409, statusText: 'Conflict' });
  await fixture.whenStable();
  expect(root.querySelector('[role=alert]')?.textContent).toContain('Draft changed');
  expect(input().value).toBe('12');
  http.expectNone({ method: 'PUT', url: '/api/drafts/d1' });
});
```

If the component uses blur-based updates, dispatch the relevant blur event. For an app with interceptors configure the actual chain before the testing backend. The absence check covers the observed window. If business logic schedules a delayed retry, explicitly advance a controlled scheduler through its documented window. The disabled button check proves UI behaviour, not server-side idempotency. Verify keyboard navigation, actual focus and visibility separately in a browser.

**Counterexample.** A service can return the correct conflict but accidentally use the refreshed version for a second PUT. A test checking only the alert would miss that. Pair request checks with independent persistence tests.
