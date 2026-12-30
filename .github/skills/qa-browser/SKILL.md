---
name: qa-browser
description: "Design or implement TypeScript Playwright Test specs, fixtures and smoke checks for mocked local browsers or protected QA."
argument-hint: "[local-mocked or real-qa, journey, acceptance criteria, plan or implement]"
disable-model-invocation: true
---
# qa-browser

Select `qa-browser`.

Read [the QA rules](../../qa-kit/RULES.md), repository policies and any reviewed `.github/qa-kit/PROJECT.md`. Default to a plan. Implement only explicitly requested test assets. No production edits, deployments, secret access or remote QA execution.

## Select the evidence

Start with the requirement ID, actor, starting data, action, visible outcome and forbidden effect. Put exhaustive boundary cases in lower layers. Reserve browser checks for critical wiring, interactions, focus, accessibility and persistence risks. For unknown UI controls, use source markup or request [qa-explore](../qa-explore/SKILL.md) with Microsoft Playwright CLI.

- **local-mocked** runs only against an approved isolated app. Register routes before navigation or the trigger. Match origin, path, query, method and body. Settle every branch, abort and report unexpected traffic, and [block service workers](https://playwright.dev/docs/api/class-browsercontext#browser-context-route) when intercepting. Enforce egress separately. A mock proves only the browser side of the boundary.
- **real-qa** is offline authoring for a separately authorized, protected job. Require [qa-environment](../qa-environment/SKILL.md), verified UI and API build IDs, synthetic roles and fresh readback. Keep mocks off the business path. Isolate this configuration from local discovery and execution.

## Build one independent test

Follow [Playwright best practices](https://playwright.dev/docs/best-practices) for the locked runner. Use [the provider guide](../../qa-kit/SOURCES.md) to find the approved Currents `playwright-best-practices` skill for the relevant fixture, locator or debugging topic. Treat community advice as secondary. Flag version or policy conflicts.

1. Use test-scoped fixtures with teardown on partial failure. Give each actor a fresh context. For writes, [isolate accounts by worker and role](https://playwright.dev/docs/auth) and records by run, shard, case and attempt. Keep auth state outside Git and reports.
2. Use roles with accessible names, labels or an agreed test ID. Scope repeated controls to their row or dialog. Avoid positional selectors unless order is the requirement. Extract repeated interactions while keeping business assertions visible.
3. Assert initial state, act once, then await a web-first assertion. Register a precise request or response wait before its trigger when relevant. Avoid sleeps, forced clicks, broad retries and network-idle waits. For keyboard cases verify focus, descriptions and recovery. Review visual changes individually.
4. Check both intended and forbidden effects. Verify persisted writes through an independent, consistent reader. For delayed effects, check a reliable completion signal and explain any limits of the read model. For conflicts check preserved input and the surviving value. State the observation window and what remains unproven.

## Verify and report

Inspect the locked runner, projects, filters, dependencies, web server, setup, teardown and artifact handling before discovery. Even `--list` loads code. With local authorization, type-check, [list the selected cases](https://playwright.dev/docs/test-cli), then run the same selection with focused tests forbidden and retries disabled for required checks. Prove sensitivity to a relevant fault in a disposable test fixture. Preserve the first failure for [triage](../qa-triage/SKILL.md). Never weaken expectations, skip a failure or auto-accept snapshots.

Return concrete paths, locator evidence, case IDs, commands, projects, counts, cleanup, mock exclusions and residual risk. Explicitly mark blocked, skipped and unexecuted checks.

## Example request

`/qa-browser real-qa — draft an offline two-editor regression spec. Editor B must keep the unsaved value and see a conflict. Do not contact QA.`

See [worked examples and optional Playwright Test Agents](../../qa-kit/examples/PLAYWRIGHT.md).
