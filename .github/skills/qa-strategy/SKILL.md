---
name: qa-strategy
description: "Plan how to bring testing to an application that has few or no tests: which risks come first, which kinds of tests, where they live, in which order to build them, and a backlog of small tasks. Use when asked for a test strategy, a test architecture, a folder structure for tests, a QA roadmap or where to begin in an old code base."
argument-hint: "[application] [journeys that must never break] [people and time]"
---
# Plan the testing of an application

Load `qa-rules` first, unless it is already loaded. Write only in `docs/testing/`. This chat plans. The tests come later, one task for each chat.

## Read first

- [Test architecture](references/architecture.md): kinds of tests, folders, rules, order

## Steps

1. **Start from facts.** Use the answer of `/qa-audit` in this chat. If there is none, load `qa-audit` and do its steps 1 and 2. Don't explore the code yourself.
2. **Ask what the repository can't tell,** in one message with at most five questions:
   - Which journeys must never break, and what would hurt people or the company most?
   - What will soon be changed, replaced or switched off?
   - Which test environments and accounts exist, and who owns them? If the scan shows a single sign-on, browser tests need accounts without a second factor. Getting them can take weeks.
   - Who writes tests, and how much time do they have?
   - Who accepts results?

   If nobody can answer, write down your assumption and who decides.
3. **List at most ten risks.** The user says how much each one would hurt. The scan shows how likely it is: many decisions, many changes, many fixes, no permission rule, no test.
4. **Give each risk the cheapest level that would notice it,** from section 1 of the architecture. Leave out every kind of test that no risk needs.
5. **Write `docs/testing/strategy.md`** from the [template](assets/strategy.md), two pages at most. Adapt the folders of section 2 to what the repository already has. Section 6 covers other kinds of applications.
6. **Write `docs/testing/backlog.md`** from the [template](assets/backlog.md), 20 rows at most, in the order of section 4. One row is one chat and one pull request. Its prompt must work in a new chat: name the file or endpoint, the case and the expected result.
7. **Check both files.** Every serious risk has a row, and every row names its risk.

## Watch for

- **Don't plan tests for everything.** Old code that nobody changes and nobody would miss can wait. Put it under "Dropped on purpose" with the reason.
- **A coverage number isn't a goal.** 80% of the easy code protects nobody. Coverage is useful as a lock: it mustn't fall.
- **Don't plan a big test framework first.** The first row brings one test of each kind into the pipeline. Helpers grow with the tests that need them.
- **Compare the number of rows with the time** that the team has, and cut from the end.
- **One person can't test an old application alone.** As soon as the pipeline runs the first tests, whoever changes something also writes its test. Put that into the rules, and tell the user that the team has to agree.

## Return

1. The two files
2. The decisions that are still open, and who has to make them
3. What you left out, and why
4. The prompt of the first row, for a new chat

See [a strategy and a backlog for an application without tests](references/example.md).

## Example

`/qa-strategy Plan the testing of this application. It has no tests. Two people often edit the same draft, and lost work is the worst that can happen. One QA engineer has eight weeks.`
