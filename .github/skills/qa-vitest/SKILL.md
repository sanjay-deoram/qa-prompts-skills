---
name: qa-vitest
description: "Write and verify Vitest tests for TypeScript behaviour, boundary tables, promise failures, mocks and controlled timers in an existing test target."
argument-hint: "[project and public API] [acceptance criteria] [plan or implement]"
disable-model-invocation: true
---
# qa-vitest

Select `qa-angular`.

Read [the QA rules](../../qa-kit/RULES.md), repository policies and any reviewed `.github/qa-kit/PROJECT.md`. Plan by default. Implement only explicitly requested tests. No production edits, installs, secret access, deployments or remote QA. Inspect scripts, setup and side effects before any approved isolated run.

## Establish the runner

Read the lockfile, project scripts, test target, config, setup files, environment and nearby specs. Use the [Vitest guide](https://vitest.dev/guide/) and [vi API](https://vitest.dev/api/vi) for the installed major. Use [Anthony Fu's vitest skill](../../qa-kit/SOURCES.md) as a supplementary reference for filtering, fixtures and mocks. Check its generated version before adopting an API. Preserve other runners. For an Angular builder, run its target so compilation, aliases and TestBed setup are retained.

## Write a discriminating test

1. Start with a public input and independently agreed output, error or side effect. Keep pure logic outside TestBed. For templates or dependency injection use [qa-angular](../qa-angular/SKILL.md). For HttpClient use [qa-http](../qa-http/SKILL.md).
2. Use named `it.each` cases for equivalent examples including both edges and nearest invalid neighbours. Separate distinct behaviours. Prefer specific assertions on meaningful results to broad snapshots. Follow the target's import conventions.
3. Await async completion, including `await expect(promise).rejects...` or `.resolves...`. Avoid an assertion hidden in a catch block that success can bypass. For a forbidden effect include a positive control proving the observer is connected.
4. Keep real domain logic. Give each test a fresh typed `vi.fn` for a boundary callback. Restore `vi.spyOn` spies after use. Clearing calls preserves implementations. Restoring spies alone does not undo module mocks, global stubs or environment changes. Avoid module replacement where injection works. Check hoisting and Browser Mode restrictions before using `vi.mock`.
5. For time-based rules use one clock, advance to just before and at the contractual deadline, and clean up in `finally` or `afterEach`. Restore real timers, globals and environment stubs you changed. Never run cases sharing clocks, mutable fixtures or module state concurrently.

## Verify selection and outcome

Use the configured non-watch command. For a direct Vitest project, use [file and name filters](https://vitest.dev/guide/filtering) for quick feedback, then remove them for the relevant suite. Confirm the intended names actually executed. No committed `.only`, passing on zero tests, blanket snapshot updates or weakened coverage thresholds. Run the project's separate type check if available and approved. Report commands, selected project, pass/fail/skip counts, defects detected and any unverified scope.

## Example request

`/qa-vitest Implement quantity 1–100 boundary tests and prove fractions fail. Use the current target and show the cases that actually ran.`

See [runnable Vitest examples](../../qa-kit/examples/VITEST.md).
