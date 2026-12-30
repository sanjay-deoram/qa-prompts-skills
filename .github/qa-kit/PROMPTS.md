# Copilot role and prompt library

Choose an agent from the picker, then send one slash command with the feature and evidence. These are explicit skills. A slash command does not select an agent or restrict permissions. Inspect the available tools before starting. Attach approved requirements, source paths, project profile and sanitized results to fresh chats. Replace draft examples with your own feature. Do not paste customer data or secrets.

## Roles

| Agent | Responsibility | Requested tools |
|---|---|---|
| [qa-planner](../agents/qa-planner.agent.md) | Read-only QA lead for repository onboarding, architecture, test design, regression and data planning. | Read and search |
| [qa-angular](../agents/qa-angular.agent.md) | Angular and TypeScript engineer for Vitest, TestBed, router, forms and HTTP boundary tests. | Read, search, edit and local execution |
| [qa-dotnet](../agents/qa-dotnet.agent.md) | C# and xUnit engineer for domain logic, ASP.NET Core integration and persistence tests. | Read, search, edit and local execution |
| [qa-browser](../agents/qa-browser.agent.md) | Playwright TypeScript engineer for browser integration, fixtures and critical journeys. | Read, search, edit and local execution |
| [qa-reviewer](../agents/qa-reviewer.agent.md) | Independent read-only test reviewer and failure investigator for critical changes. | Read and search |
| [qa-ci](../agents/qa-ci.agent.md) | GitHub Actions QA engineer for test-only PR checks and protected QA regression templates. | Read, search and edit |

## Decision guide

| Situation | Start here | Follow with |
|---|---|---|
| No QA setup | qa-planner /qa-audit | /qa-plan and one /qa-bootstrap per missing target |
| Ticket | qa-planner /qa-plan | /qa-contract, /qa-fixtures, layer-specific skills |
| PR | qa-planner /qa-regression with attached diff | qa-reviewer /qa-review with initial run evidence |
| Intermittent failure | qa-reviewer /qa-triage | One isolated reproduction and a separate reviewed fix |
| Shared QA | qa-planner /qa-environment | qa-ci /qa-ci, only after external protections |
| Framework decision | qa-planner /qa-fixtures | Select the appropriate implementer, limit edits to one layer |

## Copy-ready requests

Each command opens a procedural prompt. If command discovery is unavailable, use the linked skill text with the same role and attach [the operating rules](RULES.md). When starting a new chat, provide the previous approved decisions. No automatic handoff is assumed.

### [qa-audit](../skills/qa-audit/SKILL.md) · qa-planner

Assess an existing Angular and C# monorepo for missing tests, infrastructure and risks. Use first in each repo.

```text
/qa-audit Map the whole repo. Trace saving a draft. Show the first three test PRs, with paths and unverified assumptions.
```

### [qa-plan](../skills/qa-plan/SKILL.md) · qa-planner

Design risk-based tests, edge cases and architecture for a feature or ticket.

```text
/qa-plan Draft saves require the current version. A stale save returns 409 and must never overwrite the newer value. Include two editors.
```

### [qa-bootstrap](../skills/qa-bootstrap/SKILL.md) · qa-angular

Introduce the minimum test harness for one Angular, Playwright or xUnit project in a brownfield repo.

```text
/qa-bootstrap angular portal — plan only. Locate the existing builder and propose one test without migrating the whole suite.
```

### [qa-angular](../skills/qa-angular/SKILL.md) · qa-angular

Write Angular Vitest unit and TestBed component tests for forms, signals, routing and state.

```text
/qa-angular Implement tests for quantity limits 1 through 100 and a single pending submit in DraftEditor. Preserve the existing runner.
```

### [qa-http](../skills/qa-http/SKILL.md) · qa-angular

Test Angular HttpClient, interceptors and component-service integration with controlled responses.

```text
/qa-http Implement DraftEditor plus the real client. Hold PUT open, return 409, assert preserved input and no automatic overwrite.
```

### [qa-xunit](../skills/qa-xunit/SKILL.md) · qa-dotnet

Write C# xUnit unit tests for domain rules, handlers, collaborators and failure paths.

```text
/qa-xunit Implement a Theory for the inclusive quantity rule and a Fact proving a rejected draft cannot publish a saved event.
```

### [qa-api](../skills/qa-api/SKILL.md) · qa-dotnet

Test C# API and persistence integration using xUnit, ASP.NET Core WebApplicationFactory and isolated provider fixtures when applicable.

```text
/qa-api Plan a two-editor stale PUT with WebApplicationFactory and the existing DB provider. Prove 409, surviving value and exactly one accepted save.
```

### [qa-fixtures](../skills/qa-fixtures/SKILL.md) · qa-planner

Design mocks, factories, synthetic data ownership, worker isolation and cleanup across all layers.

```text
/qa-fixtures Design two independent editor accounts, draft factories and teardown for two parallel runs and one worker restart.
```

### [qa-browser](../skills/qa-browser/SKILL.md) · qa-browser

Design or implement TypeScript Playwright local browser integration and real QA journeys, fixtures and smoke tests.

```text
/qa-browser real-qa — draft an offline two-editor regression spec. Editor B must keep the unsaved value and see a conflict. Do not contact QA.
```

### [qa-contract](../skills/qa-contract/SKILL.md) · qa-planner

Compare Angular request and error handling against C# endpoint contracts and mock data.

```text
/qa-contract Compare Angular save error handling with the C# conflict response and existing mocks. Check status, error code, version type and nullability.
```

### [qa-regression](../skills/qa-regression/SKILL.md) · qa-planner

Perform read-only change impact analysis and choose smoke, regression and defect reproduction checks.

```text
/qa-regression Review the attached base-to-head diff changing the shared version serializer. Include indirect consumers and required regression IDs.
```

### [qa-environment](../skills/qa-environment/SKILL.md) · qa-planner

Preflight a dedicated QA environment and protected GitHub Actions runner before any real E2E test.

```text
/qa-environment Review the attached sanitized QA checklist. The UI revision matches but the API revision is unknown. What can run?
```

### [qa-ci](../skills/qa-ci/SKILL.md) · qa-ci

Design test-only GitHub Actions checks for Angular, xUnit, Playwright and protected shared-QA regression.

```text
/qa-ci Draft separate PR checks and a scheduled QA regression workflow. Map each lane to a verified command. Leave unresolved adapters inactive.
```

### [qa-review](../skills/qa-review/SKILL.md) · qa-reviewer

Independently challenge a test diff for false positives, coverage gaps, isolation and CI risks.

```text
/qa-review Review this conflict test and CI diff. Could a server that returns 409 but still writes pass? Which check catches it?
```

### [qa-triage](../skills/qa-triage/SKILL.md) · qa-reviewer

Investigate flaky tests, CI regressions, product defects and blocked environments without healing away failures.

```text
/qa-triage The conflict check passed on retry in CI. Compare worker ownership with the initial failure. Give a local reproduction plan.
```

## Additional copy-ready examples

**qa-dotnet** for a missing project

```text
/qa-bootstrap dotnet — inspect the solution filters, central package management, runner and domain project. Plan an xUnit test project with one real boundary test. Show changes to solution discovery, no new packages yet.
```

**qa-browser** for an existing app

```text
/qa-bootstrap browser — implement only the approved local Playwright test config and a first read-only navigation smoke spec. Use the locked runner and local-only app, validate the page heading and the expected role-visible action. Do not change application code or contact QA.
```

**qa-planner** for a policy change

```text
/qa-plan A user can edit their own draft only while it is open. A supervisor can read all drafts but cannot edit them. Build the role, ownership and state decision table. Cover the UI and server separately. Flag every assumption and missing transition rule.
```

**qa-angular** for UI state

```text
/qa-angular Implement a TestBed case proving the submit control stays disabled until required fields are valid. Confirm user-facing feedback after blur. Use the existing form validators and real template. State which browser behaviours remain unverified.
```

**qa-dotnet** for mock design

```text
/qa-xunit Implement an async test using the existing outbound notification seam. If validation rejects the command, no notification is queued. Include an accepted control so a disconnected fake cannot pass silently. Verify cancellation separately where specified.
```

**qa-ci** for an existing workflow

```text
/qa-ci Review CI only. Find cases where a successful job could run zero tests, skip a project, swallow a failure, use an old report or exercise a QA build unrelated to the PR. Show each observed path and a safe validation drill.
```

For a full sequence with code see [the worked change](examples/SCENARIO.md).
