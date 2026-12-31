# Prompt library

[Open the kit](START.md#1-open-the-kit-next-to-your-project), choose the agent `qa-automation-engineer`, paste a prompt and replace the details with your own. Every skill has a full example that shows the answer to expect, and a page with the steps that Copilot follows.

| I want to… | Skill |
|---|---|
| know what is tested today | [`/qa-audit`](#qa-audit) |
| know where to begin when nothing is tested | [`/qa-strategy`](#qa-strategy) |
| set up unit, integration, component and browser tests | [`/qa-bootstrap`](#qa-bootstrap) |
| plan tests from a ticket or acceptance criteria, with edge cases and errors | [`/qa-plan`](#qa-plan) |
| do acceptance testing | [`/qa-plan`](#qa-plan) gives each criterion a test, [`/qa-browser`](#qa-browser) and [`/qa-api`](#qa-api) run them |
| know which manual test cases to automate | [`/qa-plan`](#qa-plan) |
| do regression testing: know what to retest after a change | [`/qa-regression`](#qa-regression) |
| look around a page or reproduce a bug | [`/qa-explore`](#qa-explore) |
| write unit tests | [`/qa-unit`](#qa-unit) |
| protect old code before somebody changes it | [`/qa-unit`](#qa-unit) |
| write component tests for Angular, React or Vue | [`/qa-component`](#qa-component) |
| use mocks, or test how errors are handled | [`/qa-mock`](#qa-mock) |
| know whether our mocks still match the real API | [`/qa-mock`](#qa-mock) |
| write integration or API tests, or test a permission | [`/qa-api`](#qa-api) |
| write end-to-end or system tests, or check accessibility | [`/qa-browser`](#qa-browser) |
| do visual, cross-browser or mobile testing, or basic security checks | [`/qa-browser`](#qa-browser) |
| do smoke or sanity testing after a deployment | [`/qa-smoke`](#qa-smoke) |
| do load, stress or performance testing | [`/qa-load`](#qa-load) |
| show a bug with a failing test before it is fixed | [`/qa-tdd`](#qa-tdd) |
| stop tests from fighting over data or accounts | [`/qa-fixtures`](#qa-fixtures) |
| know whether my tests are any good | [`/qa-review`](#qa-review) reads them, [`/qa-mutation`](#qa-mutation) tries them out |
| find out why a test failed, or why it is flaky | [`/qa-triage`](#qa-triage) |
| run the tests for every pull request, or trust a green build | [`/qa-ci`](#qa-ci) |

## Write a good prompt

- **Give the expected result** and where it comes from. Copilot can't know it, and the application may contain the bug.
- **Name the file, page or endpoint** if you know it. A search costs more than anything else.
- **Say how far to go:** "plan", "write", "write and run" or "don't change anything".
- **Leave out** passwords, tokens and customer data. Shorten logs to the part that matters.
- **Start a new chat for each task.** [Make your credits last](CREDITS.md) explains why.

## Work through a task

**A repository without tests**

Follow [From no tests to a safety net in eight weeks](ROADMAP.md). It starts like this:

1. `/qa-audit Map the tests in this repository. The journey that matters most is [journey].`
2. In the same chat: `/qa-strategy Plan the testing of this application. [What would hurt most.] One QA engineer has [time].`
3. In a new chat for each task: the prompts from the backlog that step 2 wrote

**A new feature**

1. `/qa-plan [ticket]`
2. The prompt that the plan ends with, one task for each chat
3. In a new chat: `/qa-review Would [test files] notice if this requirement is broken? [requirement]`

**Manual test cases**

1. `/qa-plan Which of these manual test cases are worth automating, and at which level? [test cases]`
2. `/qa-browser Automate this manual test case and run it: [steps and expected results]`, or the same with the skill that the first answer names

**A bug**

1. `/qa-explore Reproduce this bug: [steps]. Expected: [result]. Don't change any data except your own.`
2. `/qa-tdd [bug]. Expected: [result]. Show it with one failing test before anyone changes the code.`
3. A developer fixes the application. Then, in the same chat: `The fix is in this branch. Run the same test again without changing it, then the suite.`

**Error handling**

1. `/qa-plan What can go wrong when people [do something]? Plan what they see, what is stored and how they go on.`
2. `/qa-mock` for what the page does, and `/qa-api` for what the server answers and stores

**A release**

1. `/qa-regression What should we retest before this release? [list of changes]`
2. After the deployment to the test environment: `/qa-smoke Run the smoke tests against [address] and tell me: go or no go?`
3. The regression run that step 1 suggests
4. If many more people will use it: `/qa-load [journey]. [Number] people at the same time, 95% of the answers in less than [time].`

**A test that fails now and then**

1. `/qa-triage [test] fails now and then. Repeat it and find out why. Don't add retries or waits.`
2. If tests disturb each other: `/qa-fixtures [test] and [test] fail when they run together. Design separate data for them.`

---

## Start

### /qa-audit

See what is tested today and what is missing.

```text
/qa-audit Map the tests in this repository. The journey that matters most is saving a draft.
```

**You get:** every test project with its command and CI job, the files where the next bug is likely, the three biggest risks, the first three things to do, and a page of project facts to check and save.

[Example: tests that exist but never run](../skills/qa-audit/references/example.md) · [Steps](../skills/qa-audit/SKILL.md)

### /qa-strategy

Plan the testing of a whole application. Best in the same chat, right after `/qa-audit`.

```text
/qa-strategy Plan the testing of this application. It has no tests. Two people often edit
the same draft, and lost work is the worst that can happen. One QA engineer has eight weeks.
```

Another prompt:

```text
/qa-strategy We have 40 browser tests and nothing else, and they take an hour.
Which of them should become faster tests, and in which order?
```

**You get:** a strategy of two pages with the risks, the kinds of tests and their folders, and a backlog of small tasks, each with a prompt to paste.

[Example: an application without tests](../skills/qa-strategy/references/example.md) · [Test architecture](../skills/qa-strategy/references/architecture.md) · [Steps](../skills/qa-strategy/SKILL.md)

### /qa-bootstrap

Set up the first test projects. A script creates them, so this costs few credits.

```text
/qa-bootstrap This repository has no tests. Set up unit, integration, component
and browser tests. Show me what you want to add, then wait for my approval.
```

Another prompt:

```text
/qa-bootstrap We have unit tests but no tests for our API. Set up integration tests
with a real SQL Server in a container. Show me the plan first.
```

**You get:** a plan to approve, then test projects in C#, Angular and Playwright with one real test of each kind, and proof that each one can fail.

[Example: the first four kinds of tests](../skills/qa-bootstrap/references/example.md) · [Steps](../skills/qa-bootstrap/SKILL.md)

## Decide what to test

### /qa-plan

Test cases for a ticket, with **edge cases** and **errors**. Each acceptance criterion gets at least one, so this is also where **acceptance tests** begin.

```text
/qa-plan Two people open the same draft. If the second save is based on an old version,
it must be refused, and nobody's work may be lost.
```

More prompts:

```text
/qa-plan Which edge cases and errors are missing in these test cases? [test cases]
```

```text
/qa-plan Which of these manual test cases are worth automating, and at which level?
[test cases]
```

**You get:** test cases with IDs, most serious first, with edge cases and errors, the cheapest level for each, open questions, and a prompt for the first test.

[Example: from a ticket to a test plan](../skills/qa-plan/references/example.md) · [Steps](../skills/qa-plan/SKILL.md)

### /qa-regression

**Regression testing** after a change or before a release. Attach the diff, or name the files that changed.

```text
/qa-regression Review the attached diff of the shared date formatter.
Who else uses it, and what should we retest?
```

Another prompt:

```text
/qa-regression Put together a regression suite for the order process from our existing tests.
Tell me which important cases have no test.
```

**You get:** each effect that users could notice, the test that would catch it or the one that is missing, and what to run now.

[Example: a small change that moves dates by a day](../skills/qa-regression/references/example.md) · [Steps](../skills/qa-regression/SKILL.md)

### /qa-explore

**Exploratory testing** of a running page. Start the application first, or ask Copilot to.

```text
/qa-explore Open http://127.0.0.1:4300 as two people who edit the same draft.
Does either of them lose work? You may save drafts.
```

**You get:** what was tried, what happened, a bug report for each problem, and locators for the tests.

[Example: two people edit the same draft](../skills/qa-explore/references/example.md) · [Steps](../skills/qa-explore/SKILL.md)

## Write tests

### /qa-unit

**Unit tests** in C# or TypeScript.

```text
/qa-unit Test QuantityPolicy. Only 1 to 100 is allowed. Run the tests and show me the results.
```

More prompts:

```text
/qa-unit Test the discount rules in DiscountPolicy. Use the attached table
of customer type, order value and expected discount. Run the tests.
```

```text
/qa-unit Record what ShippingCosts does today, because it will be changed next month.
Nobody knows the rules any more. Ask me about every result that looks strange.
```

```text
/qa-unit Which lines of src/pricing have no test? Add tests for the riskiest ones.
Take the expected results from the attached requirement, not from the code.
```

**You get:** one table with both sides of every limit, a test for each error, the result, and the faults that the tests catch.

[Example in C#: a limit, and old code that nobody can explain](../skills/qa-unit/references/example.md) · [Example in TypeScript](../skills/qa-unit/references/example-typescript.md) · [Steps](../skills/qa-unit/SKILL.md)

### /qa-component

**Component tests** in Angular, React or Vue.

```text
/qa-component Test web/src/app/drafts/draft-page.ts. An invalid quantity shows a message
when the user leaves the field, and correcting it lets them save.
A reader sees the quantity but no way to change it.
```

Another prompt:

```text
/qa-component Test the guard signed-in.ts. Without a sign-in, people land on the
sign-in page, and afterwards on the page that they wanted.
```

**You get:** a test that uses the component like a person would and checks it before, during and after a mistake.

[Example in Angular: a form, a role and a guarded route](../skills/qa-component/references/example.md) · [Example in React](../skills/qa-component/references/example-react.md) · [Steps](../skills/qa-component/SKILL.md)

### /qa-mock

**Tests with mocks,** mostly for error handling.

```text
/qa-mock Test web/src/app/drafts/draft-page.ts. After a 409 and after a 503 the typed quantity
stays and a message says that nothing was saved. A double click saves once.
```

More prompts:

```text
/qa-mock Test DraftReminder in our C# project. The owner gets one email after seven days.
If the mail server fails, the next run tries again.
```

```text
/qa-mock Compare how the draft page saves with what the API returns
and what our mocks return. Don't change anything.
```

**You get:** tests for the errors that are hard to cause with the real service, and a list of what they can't prove.

[Example in Angular: a refused save, a server that is down, and a double click](../skills/qa-mock/references/example.md) · [In C#](../skills/qa-mock/references/example-csharp.md) · [In the browser](../skills/qa-mock/references/example-browser.md) · [Compare mocks with the API](../skills/qa-mock/references/example-contract.md) · [Steps](../skills/qa-mock/SKILL.md)

### /qa-api

**Integration and API tests** in C# with a real database, or with Playwright.

```text
/qa-api Test PUT /api/drafts/{id}. Only 1 to 100 is allowed, and only editors can save.
A save based on an old version returns 409 and changes nothing.
Of ten saves at the same moment, exactly one is accepted.
```

More prompts:

```text
/qa-api Test who can delete a draft. An editor can. A reader gets 403,
and the draft is still stored. Without a sign-in it is 401.
```

```text
/qa-api Test the job that sends reminders. If one email fails,
the others are still sent, and the next run tries again.
```

**You get:** tests that send real requests and read back what was stored, their result, and the faults they catch.

[Example in C#: limits, permissions and simultaneous saves](../skills/qa-api/references/example.md) · [Example with Playwright](../skills/qa-api/references/example-playwright.md) · [Steps](../skills/qa-api/SKILL.md)

### /qa-browser

**End-to-end and system tests** in the browser with Playwright, also for accessibility, visual changes, other browsers and phones.

```text
/qa-browser Two editors open the same draft and both save. The second one must see that
somebody else changed it and keep what they typed.
Also test the whole journey with the keyboard alone.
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
/qa-browser Run DRAFT_E2E_01 and DRAFT_E2E_03 against our test environment,
so that the product owner can accept the ticket. Don't change any test.
```

```text
/qa-browser Also run the tests for saving a draft in Firefox, in Safari and on a phone screen.
Tell me what differs. Don't change a check to make it pass.
```

```text
/qa-browser Scan the draft page for accessibility problems and explain each one
in words that a developer can act on.
```

**You get:** a Playwright test, its result, and the faults it catches.

[Example: two people, and a journey with the keyboard](../skills/qa-browser/references/example.md) · [When Copilot has to look at the live page](../skills/qa-browser/references/live-page.md) · [Steps](../skills/qa-browser/SKILL.md)

### /qa-smoke

**Smoke tests** after a deployment, and **sanity checks** after a small fix.

```text
/qa-smoke Set up the tests that must pass after every deployment of the drafts application.
Then do a sanity check for the fix of DRAFT_E2E_01.
```

Another prompt:

```text
/qa-smoke Run the smoke tests against https://qa.example.com and tell me: go or no go?
```

**You get:** the few things that people can't do without, a test for each one, and a clear go or no go.

[Example: is this deployment worth testing?](../skills/qa-smoke/references/example.md) · [Steps](../skills/qa-smoke/SKILL.md)

### /qa-load

**Load, stress and performance tests** with k6. Get the agreement of the owner before you put load on a shared environment.

```text
/qa-load Test saving a draft at http://127.0.0.1:4300. While 20 people save,
95% of the saves must take less than 300 ms and less than 1% may fail.
```

Another prompt:

```text
/qa-load We expect three times as many orders on the day of the sale. Plan the load tests:
the goals, the kinds of test, the data and what the owner of the environment has to agree to.
```

**You get:** a k6 script that fails when the goal is missed, the measured times, and what the result can't tell you.

[Example: a fault that only a load test finds](../skills/qa-load/references/example.md) · [Steps](../skills/qa-load/SKILL.md)

### /qa-tdd

**Test-first (TDD):** a failing test before the fix.

```text
/qa-tdd Users can't order 100 items, but 100 is allowed.
Show the bug with one failing test before anyone changes the code.
```

**You get:** one test that fails for the right reason, a message for the developer, and the same test passing after the fix.

[Example: one cycle for a bug](../skills/qa-tdd/references/example.md) · [Steps](../skills/qa-tdd/SKILL.md)

### /qa-fixtures

Test data, test accounts and clean-up.

```text
/qa-fixtures Our tests share one editor account and fail when they run in parallel.
Design accounts and drafts for two runs at the same time.
```

**You get:** a data plan with owners and clean-up, checked against crashes and parallel runs, and the first fixture to build.

[Example: test accounts for parallel runs](../skills/qa-fixtures/references/example.md) · [Steps](../skills/qa-fixtures/SKILL.md)

## Keep tests reliable

### /qa-review

A second opinion on your tests. Use a new chat, so that Copilot doesn't defend its own work.

```text
/qa-review Would tests/conflict.spec.ts catch it if a refused save lost the user's work?
Don't change anything.
```

**You get:** defects that would slip through, most serious first, each with a file, a line and the smallest fix.

[Example: a test that passes but proves little](../skills/qa-review/references/example.md) · [Steps](../skills/qa-review/SKILL.md)

### /qa-mutation

**Mutation testing:** a tool puts small faults into the code and shows which ones no test noticed.

```text
/qa-mutation Would the tests of web/src/app/drafts/draft-page.ts notice a fault?
Add the tests that are worth it.
```

**You get:** the share of faults that the tests caught, a decision about each of the others, and the missing tests.

[Example: eleven faults that no test noticed](../skills/qa-mutation/references/example.md) · [Steps](../skills/qa-mutation/SKILL.md)

### /qa-triage

The cause of a failed or **flaky test**. Attach the log or the report.

```text
/qa-triage DRAFT_E2E_01 passed on a retry in CI. Here is the report.
Find out why. Don't change the application.
```

**You get:** the cause, how sure Copilot is, what it ruled out and who should act.

[Example: a test that passed on the retry](../skills/qa-triage/references/example.md) · [Steps](../skills/qa-triage/SKILL.md)

### /qa-ci

Tests that run by themselves, in GitHub Actions or Azure Pipelines: for pull requests, after a deployment, at night. A script writes the pipeline.

```text
/qa-ci Our tests only run on our own computers. Run them for every pull request.
Show me the plan first.
```

More prompts:

```text
/qa-ci Review our pull request workflow.
Could it be green without running the Playwright tests? Suggest the smallest fix.
```

```text
/qa-ci Run the smoke tests after every deployment to our test environment.
Stop the release if one fails. Show me the plan first.
```

```text
/qa-ci Set up a regression run every night against our test environment.
Show me the plan first.
```

```text
/qa-ci DRAFT_API_02 found a bug that has to wait for its fix.
Mark it, so that it doesn't stop every merge.
```

**You get:** a pipeline with the commands of your repository, a list of the tests that must run, and what somebody with access still has to do.

[Example: the first pipeline](../skills/qa-ci/references/example.md) · [Example: a green check that proves nothing](../skills/qa-ci/references/example-review.md) · [Steps](../skills/qa-ci/SKILL.md)
