---
name: qa-component
description: "Write, fix or run component tests for Angular, React or Vue: forms, messages, buttons, routes and guards, with one component rendered on its own. Use when a test needs a component on the screen but not the whole application. To control the answers of a server, use qa-mock."
argument-hint: "[component, form or route] [expected behaviour]"
---
# Test a component

Load `qa-rules` first, then follow the provider for the framework:

| Framework | Follow |
|---|---|
| Angular | `angular-developer` → `references/testing-fundamentals.md`, and `vitest` if the project uses Vitest |
| React or Vue, in a real browser with Playwright | `playwright-component-testing` → `references/gallery-spec.md`, then `references/react.md` or `references/vue.md` |
| React or Vue, where the project already has another way, such as Testing Library | The existing tests and that library's documentation. Don't add a second way. |

More for Angular:

| Topic | Reference |
|---|---|
| Angular Material, CDK or a component with a test harness | `angular-developer` → `references/component-harnesses.md` |
| Routes, guards and resolvers | `angular-developer` → `references/router-testing.md` |
| Forms, by type | `angular-developer` → `references/signal-forms.md`, `references/reactive-forms.md` or `references/template-driven-forms.md` |
| Menus, tabs and other accessible widgets | `angular-developer` → `references/angular-aria.md` |

## Steps

1. **Find the project's setup:** framework and version, test runner, and a nearby test to copy from. For Angular, also find out whether it uses standalone components or NgModules, and whether it is zoneless or uses zone.js.
2. **Render the real template** with the real child components. Replace only what is outside, such as the session or the API client.
3. **Act like a user.** Type, leave the field, click. For Angular, use the component's harness if it has one, and set inputs with `fixture.componentRef.setInput()`.
4. **Wait for the result.** Angular needs `await fixture.whenStable()` after every action. Playwright waits by itself with `await expect(locator)`.
5. **Check what the user gets:** text, role, value, disabled state or address. Don't check private fields, or only that the component was created.
6. **Check before, during and after a mistake.** An error message must be absent at first, appear, and go away when the mistake is corrected.
7. **Run the test, then the suite, then the project's build.** Tests can pass while the application no longer compiles.

## Watch for

Angular:

- In a zoneless project, never call `detectChanges()`. It can hide a missing update.
- A service in the component's own `providers` ignores a mock from `TestBed`. Replace it with `TestBed.overrideComponent()`.
- Look up an element again after a change, because Angular may have replaced it.
- `fakeAsync` and `tick` need zone.js. In a zoneless Vitest project use `vi.useFakeTimers()`.
- jsdom has no layout. Use `/qa-browser` for visibility, focus order and small screens.

React and Vue with Playwright:

- The old packages `@playwright/experimental-ct-react` and `-vue` were removed in Playwright 1.63. `playwright-best-practices` → `testing-patterns/component-testing.md` still describes them. Follow `playwright-component-testing` instead. For existing tests, read its `references/migration.md`.
- Stories and the gallery are test code. They mustn't become part of the released application.
- `reuseExistingServer` takes whatever already answers on that port, even another project. If a story isn't found, check the port first.

All frameworks:

- A guard or a disabled button improves the page but protects nothing. Check permission on the server with `/qa-api`.

See [a form and a guarded route in Angular](references/example.md), and [a form in React](references/example-react.md).

## Example

`/qa-component Test the quantity form. An invalid quantity shows a message when the user leaves the field, and correcting it lets them save.`
