---
name: qa-angular
description: "Write, fix or run tests for Angular components, forms, signals, routes and guards. Use when a test needs Angular to render something, inject something or navigate. For HttpClient requests use qa-http, for plain TypeScript use qa-vitest."
argument-hint: "[component, form or route] [expected behaviour]"
---
# Test Angular components, forms and routes

Role: `qa-angular`. Load `qa-rules` and `angular-developer` first, and `vitest` if the project uses Vitest.

## Read for the topic

| Topic | Reference |
|---|---|
| Any component test. Read this first. | `angular-developer` → `references/testing-fundamentals.md` |
| Angular Material, CDK or a component with a test harness | `angular-developer` → `references/component-harnesses.md` |
| Routes, guards and resolvers | `angular-developer` → `references/router-testing.md` |
| Forms, by type | `angular-developer` → `references/signal-forms.md`, `references/reactive-forms.md` or `references/template-driven-forms.md` |
| Menus, tabs and other accessible widgets | `angular-developer` → `references/angular-aria.md` |

## Steps

1. **Find the project's setup:** Angular version, test runner, standalone components or NgModules, zoneless or zone.js, and a nearby spec to copy from.
2. **Render the real template** and use the real child components. Replace services at the edge, such as the session or the API client.
3. **Act like a user.** Type, blur, click, or use the component's harness. Set inputs with `fixture.componentRef.setInput()`.
4. **Act, wait, then assert.** Use `await fixture.whenStable()` after every action. In a zoneless project, never call `detectChanges()`, because it can hide a missing update.
5. **Assert what the user gets:** text, role, value, disabled state, URL or an emitted event. Don't assert private fields or that the component was created.
6. **Run the spec, then the suite, then the project's build.** Tests can pass while the application no longer compiles.

## Watch for

- A service in the component's own `providers` ignores a mock from `TestBed`. Replace it with `TestBed.overrideComponent()`.
- Look up an element again after a change if Angular may have replaced it.
- `fakeAsync` and `tick` need zone.js. In a zoneless Vitest project use `vi.useFakeTimers()`.
- A guard improves navigation but protects nothing. Check permission on the server with `/qa-api`.
- jsdom has no layout. Use `/qa-browser` for visibility, focus order and responsive behaviour.

See [a form and a guarded route, with the faults they catch](references/example.md).

## Example

`/qa-angular Test the quantity form. An invalid quantity shows a message when the user leaves the field, and correcting it lets them save.`
