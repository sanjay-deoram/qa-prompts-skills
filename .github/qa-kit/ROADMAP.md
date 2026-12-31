# From no tests to a safety net in eight weeks

For a QA engineer who joins an application that was never tested: an ASP.NET Core API, an Angular front end and a database. The plan is for one person with 1,900 credits a month. Change what doesn't fit.

The goal isn't to test everything. After eight weeks, the things that would hurt most can't break unnoticed, and every new change brings its own tests.

1. [Before you start](#before-you-start)
2. [The plan](#the-plan)
3. [Week by week](#week-by-week)
4. [One task from start to finish](#one-task-from-start-to-finish)
5. [Show what you achieved](#show-what-you-achieved)
6. [If something is in your way](#if-something-is-in-your-way)

## Before you start

You need other people for these. Ask on the first day, because the answers take time:

| You need | From |
|---|---|
| Access to the repository, and somebody who can make a check required | The owner of the repository |
| One hour a week to agree on expected results | The product owner |
| Somebody who answers questions about the code | A developer |
| Docker on your computer, or a database server for tests | IT |
| From week 3: a test environment, permission to test there, and one account for each role, without a second factor | The people who run it |

## The plan

| Week | You build | Skills | Done when | Credits |
|---|---|---|---|---|
| 1 | The map and the plan | `/qa-audit`, `/qa-strategy` | The team agrees on the risks and on the first tasks | 150 |
| 2 | One test of each kind, run for every pull request | `/qa-bootstrap`, `/qa-ci` | A wrong expected value stops a merge | 200 |
| 3 | The three to five journeys that must never break | `/qa-plan`, `/qa-browser`, `/qa-smoke` | They run for every pull request, and the smoke tests after every deployment | 300 |
| 4 and 5 | Integration tests for the riskiest endpoints | `/qa-api`, `/qa-fixtures` | Every serious risk of the server has a test that you saw failing | 500 |
| 6 | Component tests for the pages where people type | `/qa-component`, `/qa-mock` | Nobody loses input when a save is refused or the connection breaks | 300 |
| 7 | Unit tests for the difficult rules, and regression tests every night | `/qa-unit`, `/qa-regression`, `/qa-ci` | Three green nights in a row | 250 |
| 8 | Proof and handover | `/qa-mutation`, `/qa-review` | Somebody else can take over | 200 |

The credits are an estimate for a model such as Claude Sonnet 5.6. Together they are half of what two months give you. Keep the other half for failed tests, bugs and questions. [Make your credits last](CREDITS.md) shows how.

Why in this order? Browser tests protect old code from the outside, before anyone understands it. Integration tests then find the most for each hour, because the code doesn't have to change for them. Unit tests come last for old code, but first for new code. The [test architecture](../skills/qa-strategy/references/architecture.md) explains the kinds of tests and shows where each file belongs.

## Week by week

### Week 1: know what you have

1. `/qa-audit Map the tests in this repository. The journey that matters most is [journey].` Check the page of project facts at the end of the answer, and save it.
2. Ask a developer, somebody from support and the product owner: What broke last year? What are you afraid to change? No tool can find that in the code.
3. In the same chat: `/qa-strategy Plan the testing of this application. [What would hurt most.] One QA engineer has eight weeks.` Use a strong model for these two steps.
4. Show the team both files, `docs/testing/strategy.md` and `docs/testing/backlog.md`. Agree on one rule: **from week 3 on, whoever changes something also writes its test.** You can't test the old code and the new code alone.

### Week 2: one test of each kind

1. `/qa-bootstrap This repository has no tests. Set up unit, integration, component and browser tests. Show me what you want to add, then wait for my approval.`
2. `/qa-ci Our tests only run on our own computers. Run them for every pull request. Show me the plan first.`
3. Open a pull request with a wrong expected value and show the team the red check. Then ask for the jobs to become required.

Don't write more tests before this works. Tests that nobody runs are out of date after a month.

### Week 3: the main journeys

1. `/qa-plan [journey]. What must people be able to do, and what must never happen?` Agree on the expected results with the product owner. These are your acceptance tests.
2. For each journey, in its own chat: `/qa-browser [case ID and its line from the plan]`
3. `/qa-smoke Set up the tests that must pass after every deployment.`
4. `/qa-ci Run the smoke tests after every deployment to our test environment. Stop the release if one fails. Show me the plan first.`

Five browser tests that never fail by accident are worth more than fifty that nobody believes.

### Weeks 4 and 5: the riskiest endpoints

1. Take the next row of the backlog and paste its prompt into a new chat. One or two rows a day are a good speed.
2. For every endpoint ask: Who may do this? What is stored, and what is stored after a refusal? What if two people do it at the same time? What if the same request comes twice?
3. After every fifth task, in a new chat: `/qa-review Would [test files] notice if [risk]? Don't change anything.`

You will find bugs. That is the point. Show each one with `/qa-tdd`, and leave the fix to a developer.

### Week 6: the pages

1. `/qa-component [page]. An invalid value shows a message, and correcting it lets people save. [Who may see and change what.]`
2. `/qa-mock [page]. After a refused save, a slow answer and a lost connection, what people typed is still there. A double click saves once.`

### Week 7: rules, and the night

1. `/qa-unit [class]. [The rule.]` for rules with many cases: prices, dates, limits.
2. `/qa-unit Record what [class] does today, because it will be changed next month.` for old code that nobody can explain.
3. `/qa-regression Put together a regression suite for [journey] from our existing tests. Tell me which important cases have no test.`
4. `/qa-ci Set up a regression run every night against our test environment. Show me the plan first.` Decide who reads the result every morning.

### Week 8: proof and handover

1. `/qa-mutation Would the tests of [the most important file] notice a fault? Add the tests that are worth it.`
2. If speed is one of your risks: `/qa-load [journey]. [Number] people at the same time, 95% of the answers in less than [time].`
3. Write the measured coverage into `.github/qa/lowest-coverage.json`, so that it can't fall.
4. Go through the strategy with the team: What is protected? What isn't, and who accepts that? Who repairs a red check? Then plan the next tasks together.

### After that

| When | What |
|---|---|
| Every ticket | `/qa-plan`, then tests by whoever makes the change. You review them with `/qa-review`. |
| Every small fix | A sanity check of that one thing with `/qa-smoke` |
| Every release | `/qa-regression What should we retest before this release? [list of changes]` |
| Every month | One old risk from the backlog, one file with `/qa-mutation`, and a look at the slowest tests |

## One task from start to finish

A row of the backlog is done when:

- the expected result comes from a person or a document, not from the code
- you saw the test fail once for the right reason
- it passes alone and together with all others
- somebody else has read it
- it runs in the pipeline, and its case ID is in the backlog

You are responsible for a test, also when Copilot wrote it. If you can't explain what it proves, don't merge it.

## Show what you achieved

Report these four numbers every two weeks:

| Number | Why |
|---|---|
| Serious risks with a test, for example 7 of 10 | This is the real progress |
| Bugs found before users found them | This is what the work is for |
| Minutes until a pull request has its result | Above 15 minutes, people stop waiting for it |
| Tests that fail now and then | One is enough to make people ignore all others. The goal is 0. |

Don't report the number of tests or the coverage. Both can grow without protecting anybody.

## If something is in your way

| Problem | What helps |
|---|---|
| You have only two weeks | Weeks 1 and 2, then one journey in the browser |
| The application can't start in a test, people use a single sign-on, or there is no Docker | [Section 6 of the test architecture](../skills/qa-strategy/references/architecture.md#6-if-your-application-is-different) |
| Nobody knows what the correct result is | Record what the application does today and mark the test as a record. Ask about everything that looks strange. |
| A test found a bug that won't be fixed soon | Keep the test and mark it as a known bug, so that it doesn't stop every merge: `/qa-ci [test] found a bug that has to wait. Mark it.` |
| A test fails now and then | `/qa-triage`, on the same day. If it takes longer, take the test out of the required checks and give it an owner. |
| Developers don't write tests | Show them the first bug that a test stopped. Offer to write the first test of each kind with them. |
| There is no test environment | Everything except smoke and nightly tests works without one |
