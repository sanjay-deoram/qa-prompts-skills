---
name: qa-angular
description: "Test Angular templates, signals, forms, routing and injected dependencies through public behaviour with the existing test runner."
argument-hint: "[project, component or route] [acceptance criteria] [plan or implement]"
disable-model-invocation: true
---
# qa-angular

Select `qa-angular`.

Read [the QA rules](../../qa-kit/RULES.md), repository policies and any reviewed `.github/qa-kit/PROJECT.md`. Plan by default. Implement only explicitly requested tests. No production edits, dependency changes, secret access, deployments or remote QA. Inspect the target and hooks before any approved isolated run.

## Identify the actual project

Read the lockfile, workspace test target, test tsconfig, setup, a nearby spec and the real template and providers. Identify standalone vs NgModule, forms API, change detection mode and runner. Follow the approved [angular-developer testing references](../../qa-kit/SOURCES.md) for the installed version. New CLI defaults do not authorize a migration. Use [qa-vitest](../qa-vitest/SKILL.md) for plain TypeScript in Vitest and [qa-http](../qa-http/SKILL.md) for HTTP.

## Test one observable outcome at a time

1. Name the accepted behaviour and a plausible failure. Configure TestBed before creating the fixture. Import standalone components or the owning NgModule. Keep real collaborators for the interaction under test. Use a focused fake for an external dependency. For a component-scoped provider, check the component injector. A root override can leave the component using another instance.
2. Use the real template. Set required inputs with `fixture.componentRef.setInput` where supported, or bind through a test host. Drive an existing component harness or DOM events. Check public outputs via a host or subscriber. Avoid private fields, blanket schemas and assertions that only check component creation.
3. In a zoneless test, change inputs, signals or DOM state through public actions, then `await fixture.whenStable()` before reading rendered state. Forced change detection can mask a missing notification. Resolve controlled async work that blocks stability before awaiting it. With Vitest, avoid Zone.js [fakeAsync and tick](https://angular.dev/api/core/testing/fakeAsync). Preserve the supported async strategy in older targets.
4. For forms, exercise the actual update trigger (input, blur or submit). Verify initial state, invalid feedback, correction and the resulting action. For async work check pending, success and recovery where specified. Re-query elements that may have been replaced.
5. For routing, use [provideRouter and RouterTestingHarness](https://angular.dev/guide/routing/testing) where supported with the relevant real route, guard or resolver. Await navigation and assert the destination URL and rendered content for allowed and redirected users. Test authorization at the API separately.

## Verify

Run the selected spec through the configured non-watch target and then the relevant suite when approved. Report project, paths, command, executed test names, skips, failures and remaining risks. A DOM emulator cannot establish visual layout, focus traversal or browser compatibility. See the [Angular example](../../qa-kit/examples/ANGULAR.md) and [component scenarios](https://angular.dev/guide/testing/components-scenarios).

## Example request

`/qa-angular Implement a DraftEditor form test. Blur an invalid quantity, verify the message and disabled save, then correct it to 1 and prove submission becomes available. Keep the current runner.`
