# Test strategy for [application]

Owner: [name]. Last reviewed: [date]. Two pages at most. If something isn't decided, write who decides it.

## What must never happen

| Risk | Who is hurt | How likely, and why | Protected by |
|---|---|---|---|
| [A customer sees the order of somebody else] | | [no permission test, 3 fixes this year] | [integration tests, `ORDER_API_03`] |

## Journeys that must always work

1. [Sign in, find a product, pay]

## Which tests we write

| Kind | Answers for us | Where | Runs | Required to merge |
|---|---|---|---|---|
| Unit | | `tests/[App].UnitTests` | every pull request | |
| Integration | | `tests/[App].IntegrationTests` | every pull request | |
| Component | | next to the code in `web/src` | every pull request | |
| End-to-end | | `e2e/tests` | every pull request | |
| Smoke | | `e2e/tests`, tag `@smoke` | after every deployment | |
| Regression | | tag `@regression` | every night | |

**What we don't test, and why:** [older browsers, because ...]

## Rules for the team

- Every change brings its test, written by the person who makes the change.
- A failed check is repaired or reverted the same day. Nobody merges around it.
- A test that fails now and then gets an owner and a date, and leaves the required checks until it is repaired.
- [Who reviews tests]

## Environments, data and people

| | |
|---|---|
| Test environment and its owner | |
| Test accounts, one for each role | |
| What stands in for email, payment and other companies | |
| Who accepts a result | |

## Phases

| Phase | Until | Done when |
|---|---|---|
| 1. One test of each kind in the pipeline | | All kinds run for every pull request, and a wrong expected value stops the merge |
| 2. The main journeys are protected | | The journeys above run for every pull request and after every deployment |
| 3. The biggest risks are protected | | Every P0 case in the backlog has a test that was seen failing |
| 4. It stays that way | | Coverage can't fall, required cases can't disappear, somebody owns every failure |

## Decisions still open

| Question | Who decides | By |
|---|---|---|
| | | |
