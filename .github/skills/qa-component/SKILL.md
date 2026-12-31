---
name: qa-component
description: "Write, fix or run component tests for Angular, React or Vue: forms, messages, buttons, roles, routes and guards, with a component rendered on its own. Use when a test needs a component on the screen but not the whole application. To control the answers of a server, use qa-mock."
argument-hint: "[component, form or route] [expected behaviour]"
---
# Test a component

Load `qa-rules` first, unless it is already loaded.

## Read first

- One existing component test of the project, with its helpers. If there is none: the example for [Angular](references/example.md) or [React](references/example-react.md)
- Angular: `angular-developer` → `references/testing-fundamentals.md`
- React or Vue in a real browser: `playwright-component-testing` → `references/gallery-spec.md`

## Open only when needed

| You need | Chapter |
|---|---|
| Angular Material, CDK or another component with a test harness | `angular-developer` → `references/component-harnesses.md` |
| Routes, guards and resolvers | `angular-developer` → `references/router-testing.md` |
| A form of a certain type | `angular-developer` → `references/reactive-forms.md` or `references/template-driven-forms.md`. `references/signal-forms.md` is long, so search it. |
| Menus, tabs and other widgets with keyboard control | Search `angular-developer` → `references/angular-aria.md` |
| Details for React or Vue | `playwright-component-testing` → `references/react.md` or `references/vue.md` |

If a React or Vue project already uses another way, such as Testing Library, keep it.

## Steps

1. **Read the template and the requirement.** For Angular, also look whether the project uses zone.js. No helper for pages yet? `/qa-bootstrap web` creates `src/testing/page.ts`.
2. **Render the real template with its real child components.** If the component needs an address, a guard or a sign-in, open it through its route. Replace only the server.
3. **Act like a user.** Find things by label, role and text. Type, leave the field, click.
4. **Wait for the result** after every action, never for a fixed time.
5. **Check what the user gets:** text, role, value, disabled state or address. Don't check private fields, or only that the component was created.
6. **Check before, during and after a mistake.** An error message must be absent at first, appear, and go away when the mistake is corrected.
7. **Test every role that sees something different.** A guard that sends everyone away would pass a test for the reader alone.
8. **Run the tests,** then the suite, then the project's build. Tests can pass while the application no longer compiles.

## Watch for

Angular:

- Don't call `detectChanges()`. It can hide a missing update. `fixture.autoDetectChanges()` works with and without zone.js.
- With zone.js, the answer of a mock comes from outside Angular's zone, and a page without signals doesn't change. `fixture.ngZone?.run(() => undefined)` has the effect of a real answer.
- `await fixture.whenStable()` doesn't wait for promises that the application awaits. Let one task pass first: `await new Promise(resolve => setTimeout(resolve))`. `settle()` in `page.ts` does all three.
- `whenStable()` never ends while a guard waits for an answer. Wait for the request instead: `await vi.waitFor(() => server.expectOne('/api/session'))`.
- With Vitest, Angular runs all test files in one environment. An `afterEach` in a shared helper then works only for the first file. Use `onTestFinished()` inside the helper.
- A service in the component's own `providers` ignores a mock from `TestBed`. Replace it with `TestBed.overrideComponent()`.
- `fakeAsync` and `tick` need zone.js. Without it, use `vi.useFakeTimers()`.
- jsdom has no layout. Use `/qa-browser` for visibility, focus order and small screens.

React and Vue with Playwright:

- The packages `@playwright/experimental-ct-react` and `-vue` were removed in Playwright 1.63. `playwright-best-practices` → `testing-patterns/component-testing.md` still describes them. For existing tests, read `playwright-component-testing` → `references/migration.md`.
- Stories and the gallery are test code. They mustn't become part of the released application.

A guard or a disabled button improves the page but protects nothing. Check permission on the server with `/qa-api`.

## Example

`/qa-component Test web/src/app/drafts/draft-page.ts. An invalid quantity shows a message when the user leaves the field, and correcting it lets them save. A reader sees the quantity but no way to change it.`
