# Prompt library

[Open the kit](START.md#1-open-the-kit-next-to-your-project), choose the agent `qa-automation-engineer`, paste a prompt and replace the details with your own. Every skill has a full example that shows the answer to expect, and a page with the steps that Copilot follows.

| I want to… | Skill |
|---|---|
| know what is tested today | [`/qa-audit`](#qa-audit) |
| set up tests where there are none | [`/qa-bootstrap`](#qa-bootstrap) |
| decide what to test for a ticket | [`/qa-plan`](#qa-plan) |
| know which manual test cases to automate | [`/qa-plan`](#qa-plan) |
| know what to retest after a change | [`/qa-regression`](#qa-regression) |
| look around a page or reproduce a bug | [`/qa-explore`](#qa-explore) |
| test a user journey with Playwright | [`/qa-browser`](#qa-browser) |
| test an endpoint, a permission or what is stored | [`/qa-api`](#qa-api) |
| stop tests from fighting over data or accounts | [`/qa-fixtures`](#qa-fixtures) |
| know whether my tests are any good | [`/qa-review`](#qa-review) |
| find out why a test failed | [`/qa-triage`](#qa-triage) |
| trust a green build | [`/qa-ci`](#qa-ci) |

## Write a good prompt

- **Give the expected result** and where it comes from. Copilot can't know it, and the application may contain the bug.
- **Name the file, page or endpoint** if you know it.
- **Say how far to go:** "plan", "write", "write and run" or "don't change anything".
- **Leave out** passwords, tokens and customer data. Shorten logs to the part that matters.

## Work through a task

**A new feature**

1. `/qa-plan [ticket]`
2. The prompt that the plan ends with, one test at a time
3. In a new chat: `/qa-review Would [test files] notice if this requirement is broken? [requirement]`

**Manual test cases**

1. `/qa-plan Which of these manual test cases are worth automating, and at which level? [test cases]`
2. `/qa-browser Automate this manual test case and run it: [steps and expected results]`, or the same with `/qa-api`

**A bug**

1. `/qa-explore Reproduce this bug: [steps]. Expected: [result]. Don't change any data except your own.`
2. `/qa-browser Show this bug with one failing test: [bug]. Expected: [result].`, or the same with `/qa-api`
3. A developer fixes the application. Then, in the same chat: `The fix is in this branch. Run the same test again without changing it, then the suite.`

**A test that fails now and then**

1. `/qa-triage [test] fails now and then. Repeat it and find out why. Don't add retries or waits.`
2. If tests disturb each other: `/qa-fixtures [test] and [test] fail when they run together. Design separate data for them.`

**A repository without tests you can trust**

1. `/qa-audit Map the tests in this repository. The journey that matters most is [journey].`
2. The first of the three tasks that the audit suggests
3. `/qa-ci Review our pull request workflow. Could it be green although an important test didn't run?`

---

## Start

### /qa-audit

```text
/qa-audit Map the tests in this repository. The journey that matters most is saving a draft.
```

**You get:** every test project with its command and CI job, the three biggest risks, the first three things to do, and a page of project facts to check and save.

[Example: tests that exist but never run](../skills/qa-audit/references/example.md) · [Steps](../skills/qa-audit/SKILL.md)

### /qa-bootstrap

```text
/qa-bootstrap This repository has no Playwright tests.
Show me what you want to add, then wait for my approval.
```

**You get:** a short plan to approve, then a small setup with one real test, and proof that it can fail.

[Example: a small Playwright setup](../skills/qa-bootstrap/references/example.md) · [Steps](../skills/qa-bootstrap/SKILL.md)

## Decide what to test

### /qa-plan

```text
/qa-plan Two people open the same draft. If the second save is based on an old version,
it must be refused, and nobody's work may be lost.
```

**You get:** test cases with IDs, most serious first, the cheapest level for each, open questions, and a prompt for the first test.

[Example: from a ticket to a test plan](../skills/qa-plan/references/example.md) · [Steps](../skills/qa-plan/SKILL.md)

### /qa-regression

Attach the diff, or name the files that changed.

```text
/qa-regression Review the attached diff of the shared date formatter.
Who else uses it, and what should we retest?
```

**You get:** each effect that users could notice, the test that would catch it or the one that is missing, and what to run now.

[Example: a small change that moves dates by a day](../skills/qa-regression/references/example.md) · [Steps](../skills/qa-regression/SKILL.md)

## Automate

### /qa-explore

Start the application first, or ask Copilot to.

```text
/qa-explore Open http://127.0.0.1:4300 as two people who edit the same draft.
Does either of them lose work? You may save drafts.
```

**You get:** what was tried, what happened, a bug report for each problem, and locators for the tests.

[Example: two people edit the same draft](../skills/qa-explore/references/example.md) · [Steps](../skills/qa-explore/SKILL.md)

### /qa-browser

```text
/qa-browser Write the scenario DRAFT_E2E_01 from specs/saving-a-draft.plan.md and run it.
```

More prompts:

```text
/qa-browser Automate this manual test case and run it:
Open a draft. Change the quantity to 12 and select Save.
Expected: "Saved" appears, and 12 is still there after a reload.
```

```text
/qa-browser DRAFT_E2E_03 fails because the Save button was renamed to "Save draft" on purpose.
Repair the test and run it.
```

```text
/qa-browser Check that people can edit a draft with the keyboard alone,
and scan the page for accessibility problems.
```

**You get:** a Playwright test written from the live page, its result, and the faults it catches.

[Example: a refused save must keep the user's work](../skills/qa-browser/references/example.md) · [Steps](../skills/qa-browser/SKILL.md)

### /qa-api

```text
/qa-api Test saving a draft. Only 1 to 100 is allowed.
A save based on an old version must return 409 and must not change the stored draft.
```

Another prompt:

```text
/qa-api Test who can save a draft. An editor can.
A reader gets 403 and nothing is stored. Without a sign-in it is 401.
```

**You get:** tests that send real requests and read back what was stored, their result, and the faults they catch.

[Example: limits and an outdated save with Playwright](../skills/qa-api/references/example.md) · [Example in C#](../skills/qa-api/references/example-csharp.md) · [Steps](../skills/qa-api/SKILL.md)

### /qa-fixtures

```text
/qa-fixtures Our tests share one editor account and fail when they run in parallel.
Design accounts and drafts for two runs at the same time.
```

**You get:** a data plan with owners and clean-up, checked against crashes and parallel runs, and the first fixture to build.

[Example: test accounts for parallel runs](../skills/qa-fixtures/references/example.md) · [Steps](../skills/qa-fixtures/SKILL.md)

## Keep it reliable

### /qa-review

Use a new chat, so that Copilot doesn't defend its own work.

```text
/qa-review Would tests/conflict.spec.ts catch it if a refused save lost the user's work?
Don't change anything.
```

**You get:** defects that would slip through, most serious first, each with a file, a line and the smallest fix.

[Example: a test that passes but proves little](../skills/qa-review/references/example.md) · [Steps](../skills/qa-review/SKILL.md)

### /qa-triage

Attach the log or the report.

```text
/qa-triage DRAFT_E2E_01 passed on a retry in CI. Here is the report.
Find out why. Don't change the application.
```

**You get:** the cause, how sure Copilot is, what it ruled out and who should act.

[Example: a test that passed on the retry](../skills/qa-triage/references/example.md) · [Steps](../skills/qa-triage/SKILL.md)

### /qa-ci

```text
/qa-ci Review our pull request workflow.
Could it be green without running the Playwright tests? Suggest the smallest fix.
```

Another prompt:

```text
/qa-ci Set up a regression run every weekday morning against our test environment.
Show me the plan first.
```

**You get:** each way to be green by mistake, the change that closes it, and a list of things to try before you rely on it.

[Example: a green check that proves nothing](../skills/qa-ci/references/example.md) · [Steps](../skills/qa-ci/SKILL.md)
