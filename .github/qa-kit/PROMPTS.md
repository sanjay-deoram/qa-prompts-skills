# Prompt library

[Open the kit](START.md#1-open-the-kit-next-to-your-project), choose the role, paste the prompt and replace the details with your own. Every command has a full example that shows the answer to expect, and a page with the steps that Copilot follows.

| I want to… | Role | Command |
|---|---|---|
| know what is tested today | `qa-planner` | [`/qa-audit`](#qa-audit) |
| decide what to test for a ticket | `qa-planner` | [`/qa-plan`](#qa-plan) |
| check whether the client, the API and the mocks agree | `qa-planner` | [`/qa-contract`](#qa-contract) |
| stop tests from fighting over data or accounts | `qa-planner` | [`/qa-fixtures`](#qa-fixtures) |
| know what to retest after a change | `qa-planner` | [`/qa-regression`](#qa-regression) |
| know whether a test environment is ready | `qa-planner` | [`/qa-environment`](#qa-environment) |
| set up tests where there are none | `qa-angular`, `qa-dotnet` or `qa-browser` | [`/qa-bootstrap`](#qa-bootstrap) |
| show a bug with a failing test first | `qa-angular`, `qa-dotnet` or `qa-browser` | [`/qa-tdd`](#qa-tdd) |
| test TypeScript logic | `qa-angular` | [`/qa-vitest`](#qa-vitest) |
| test an Angular component, form or route | `qa-angular` | [`/qa-angular`](#qa-angular) |
| test what a page does with a server's answer | `qa-angular` | [`/qa-http`](#qa-http) |
| test a C# rule or class | `qa-dotnet` | [`/qa-xunit`](#qa-xunit) |
| test an endpoint, a permission or what is stored | `qa-dotnet` | [`/qa-api`](#qa-api) |
| look around a page or reproduce a bug | `qa-browser` | [`/qa-explore`](#qa-explore) |
| test a user journey with Playwright | `qa-browser` | [`/qa-browser`](#qa-browser) |
| know whether my tests are any good | `qa-reviewer` | [`/qa-review`](#qa-review) |
| find out why a test failed | `qa-reviewer`, or a role that can run it | [`/qa-triage`](#qa-triage) |
| trust a green build | `qa-ci` | [`/qa-ci`](#qa-ci) |

## Write a good prompt

- **Give the expected result** and where it comes from. Copilot can't know it, and the code may contain the bug.
- **Name the file, page or endpoint** if you know it.
- **Say how far to go:** "plan", "write", "write and run" or "don't change anything".
- **Leave out** passwords, tokens and customer data. Shorten logs to the part that matters.

## Work through a task

**A new feature**

1. `qa-planner`: `/qa-plan [ticket]`
2. The role and prompt that the plan ends with, one test at a time
3. `qa-reviewer`, in a new chat: `/qa-review Would [test files] notice if this requirement is broken? [requirement]`

**A bug**

1. `qa-browser`: `/qa-explore Reproduce this bug: [steps]. Expected: [result]. Don't change any data except your own.`
2. The role for that level: `/qa-tdd Show this bug with one failing test: [bug]. Expected: [result].`
3. A developer fixes the application. Then, in the same role: `/qa-tdd The fix is in this branch. Run the same test again without changing it, then the suite.`

**A test that fails now and then**

1. The role that can run it: `/qa-triage [test] fails now and then. Repeat it and find out why. Don't add retries or waits.`
2. If tests disturb each other, `qa-planner`: `/qa-fixtures [test] and [test] fail when they run together. Design separate data for them.`

**A repository without tests you can trust**

1. `qa-planner`: `/qa-audit Map the tests in this repository. The journey that matters most is [journey].`
2. The first of the three tasks that the audit suggests
3. `qa-ci`: `/qa-ci Review our pull request workflow. Could it be green although an important test didn't run?`

---

## Understand and plan

### /qa-audit

Role `qa-planner`

```text
/qa-audit Map the tests in this repository. The journey that matters most is saving a draft.
```

**You get:** every test project with its command and CI job, the three biggest risks, the first three things to do, and a page of project facts to check and save.

[Example: tests that exist but never run](../skills/qa-audit/references/example.md) · [Steps](../skills/qa-audit/SKILL.md)

### /qa-plan

Role `qa-planner`

```text
/qa-plan Two people open the same draft. If the second save is based on an old version, it must be refused, and nobody's work may be lost.
```

**You get:** test cases with IDs, most serious first, the cheapest level for each, open questions, and a prompt for the first test.

[Example: from a ticket to a test plan](../skills/qa-plan/references/example.md) · [Steps](../skills/qa-plan/SKILL.md)

### /qa-contract

Role `qa-planner`

```text
/qa-contract Compare how the draft editor handles a refused save with what the API returns and what our mocks return.
```

**You get:** a table of what was agreed, what each side really does, the risk of each difference and a pair of tests that would show it.

[Example: a client, an API and a mock that disagree](../skills/qa-contract/references/example.md) · [Steps](../skills/qa-contract/SKILL.md)

### /qa-fixtures

Role `qa-planner`

```text
/qa-fixtures Our tests share one editor account and fail when they run in parallel. Design accounts and drafts for two runs at the same time.
```

**You get:** a data plan with owners and clean-up, checked against crashes and parallel runs, and the first fixture to build.

[Example: test accounts for parallel runs](../skills/qa-fixtures/references/example.md) · [Steps](../skills/qa-fixtures/SKILL.md)

### /qa-regression

Role `qa-planner`. Attach the diff, or name the files that changed.

```text
/qa-regression Review the attached diff of the shared date formatter. Who else uses it, and what should we retest?
```

**You get:** each effect that users could notice, the test that would catch it or the one that is missing, and what to run now.

[Example: a small change that moves dates by a day](../skills/qa-regression/references/example.md) · [Steps](../skills/qa-regression/SKILL.md)

### /qa-environment

Role `qa-planner`. Paste what you know about the environment. Copilot doesn't contact it.

```text
/qa-environment The UI build matches the release, but nobody knows which API build is deployed. What can we still test?
```

**You get:** what is ready, not ready or unknown, who can fix it, and what you can test in the meantime.

[Example: an environment with an unknown API build](../skills/qa-environment/references/example.md) · [Steps](../skills/qa-environment/SKILL.md)

## Start testing

### /qa-bootstrap

Role `qa-angular`, `qa-dotnet` or `qa-browser`, depending on the kind of tests

```text
/qa-bootstrap This Angular workspace has no Playwright tests. Show me what you want to add, then wait for my approval.
```

**You get:** a short plan to approve, then a small setup with one real test, and proof that it can fail.

[Example: a small Playwright setup](../skills/qa-bootstrap/references/example.md) · [Steps](../skills/qa-bootstrap/SKILL.md)

### /qa-tdd

Role `qa-angular`, `qa-dotnet` or `qa-browser`, depending on where the bug shows

```text
/qa-tdd Users can't order 100 items, but 100 is allowed. Show the bug with one failing test before anyone changes the code.
```

**You get:** one test that fails for the right reason, to hand to a developer. After the fix, the same test passing.

[Example: one cycle for a bug](../skills/qa-tdd/references/example.md) · [Steps](../skills/qa-tdd/SKILL.md)

## Test the frontend

### /qa-vitest

Role `qa-angular`

```text
/qa-vitest Test isValidQuantity. Only whole numbers from 1 to 100 are allowed. Run the tests and show me the results.
```

**You get:** a table of cases at and around each limit, the result of the run, and the faults that the tests catch.

[Example: a limit and a timer](../skills/qa-vitest/references/example.md) · [Steps](../skills/qa-vitest/SKILL.md)

### /qa-angular

Role `qa-angular`

```text
/qa-angular Test the quantity form. An invalid quantity shows a message when the user leaves the field, and correcting it lets them save.
```

**You get:** a test that uses the component like a person does and checks what they see.

[Example: a form and a guarded route](../skills/qa-angular/references/example.md) · [Steps](../skills/qa-angular/SKILL.md)

### /qa-http

Role `qa-angular`

```text
/qa-http Test the draft editor when a save is refused with a 409. The user must see a message and keep what they typed. Also test a normal save.
```

**You get:** tests that control the server's answer and check both the request and the page.

[Example: a refused save and an accepted one](../skills/qa-http/references/example.md) · [Steps](../skills/qa-http/SKILL.md)

## Test the backend

### /qa-xunit

Role `qa-dotnet`

```text
/qa-xunit Test the quantity rule. Only 1 to 100 is allowed. Run the tests and show me the results.
```

**You get:** a parameterised test, run with the right command for your test platform.

[Example: a limit in C#](../skills/qa-xunit/references/example.md) · [Steps](../skills/qa-xunit/SKILL.md)

### /qa-api

Role `qa-dotnet`

```text
/qa-api Test saving a draft. A save based on an old version must return 409 and must not change the stored draft. A read-only user must get 403.
```

**You get:** tests that send real requests to your API in memory and read back what was stored.

[Example: a stale save and a read-only user](../skills/qa-api/references/example.md) · [Steps](../skills/qa-api/SKILL.md)

## Test in the browser

### /qa-explore

Role `qa-browser`. Start the application first, or ask Copilot to.

```text
/qa-explore Open http://127.0.0.1:4300 as two people who edit the same draft. Does either of them lose work? You may save drafts.
```

**You get:** what was tried, what happened, a bug report for each problem, and locators for the tests.

[Example: two people edit the same draft](../skills/qa-explore/references/example.md) · [Steps](../skills/qa-explore/SKILL.md)

### /qa-browser

Role `qa-browser`

```text
/qa-browser Write the scenario DRAFT_E2E_01 from specs/saving-a-draft.plan.md and run it.
```

**You get:** a Playwright test written from the live page, its result, and the faults it catches.

[Example: a refused save must keep the user's work](../skills/qa-browser/references/example.md) · [Steps](../skills/qa-browser/SKILL.md)

## Check and protect

### /qa-review

Role `qa-reviewer`, in a new chat

```text
/qa-review Would tests/conflict.spec.ts catch it if a refused save lost the user's work? Don't change anything.
```

**You get:** defects that would slip through, most serious first, each with a file, a line and the smallest fix.

[Example: a test that passes but proves little](../skills/qa-review/references/example.md) · [Steps](../skills/qa-review/SKILL.md)

### /qa-triage

Role `qa-reviewer` for logs and reports. To open a trace or repeat the test, use the role for that layer.

```text
/qa-triage DRAFT_E2E_01 passed on a retry in CI. Here is the report. Find out why. Don't change the application.
```

**You get:** the cause, how sure Copilot is, what it ruled out and who should act.

[Example: a test that passed on the retry](../skills/qa-triage/references/example.md) · [Steps](../skills/qa-triage/SKILL.md)

### /qa-ci

Role `qa-ci`

```text
/qa-ci Review our pull request workflow. Could it be green without running the Playwright tests? Suggest the smallest fix.
```

**You get:** each way to be green by mistake, the change that closes it, and a list of things to try before you rely on it.

[Example: a green check that proves nothing](../skills/qa-ci/references/example.md) · [Steps](../skills/qa-ci/SKILL.md)
