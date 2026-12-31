---
name: qa-plan
description: "Turn a ticket, user story or acceptance criteria into a short list of test cases: what could go wrong, edge cases, errors, and the cheapest kind of test that would catch each one. Use when asked what to test, for test cases, scenarios or acceptance tests, or which manual test cases to automate. For a whole application use qa-strategy."
argument-hint: "[requirement, ticket, acceptance criteria or manual test cases] [relevant files]"
---
# Plan the tests for a change

Load `qa-rules` first, unless it is already loaded. Read and search only. The plan is the only file you may write.

## Read first

- [Test design checklist](references/test-design.md): techniques, edge cases and errors

## Steps

1. **Write down the rules.** List what must happen and what must never happen, with the source of each. Give every acceptance criterion a number. If the ticket is silent and the answer changes a result, ask. Don't take the answer from the code, because the code may contain the bug.
2. **Look for ways to break each rule** with the checklist. Keep the cases that could really happen here.
3. **Plan the errors too.** For everything that can fail, say what the user sees, what is stored, how they can go on, and who finds out. If the ticket doesn't say, it is an open question.
4. **Choose the cheapest level that would catch each failure:**

   | The failure would be in | Test with | This level can't show |
   |---|---|---|
   | a rule or a calculation | `/qa-unit` | that the application uses the rule |
   | a component, form or route | `/qa-component` | layout, focus or a real server |
   | how the page or a class handles a slow, refused or failed answer | `/qa-mock` | that the server really answers that way |
   | validation, permissions, stored data or simultaneous updates | `/qa-api` | what the user sees |
   | the page and the server together, keyboard use, focus or layout | `/qa-browser` | every edge case, because it is slow |
   | response times when many people use it | `/qa-load` | whether the results are right |

   Cover edge cases at the lower levels and keep the browser for a few journeys. If a rule is already tested at one level, don't repeat every case at the next.
5. **Rank the cases.** Use the team's scale. If there is none, use P0 for lost data, access by the wrong person or a wrong critical result, P1 for a broken main journey and P2 for the rest.
6. **Give each case an ID** of capital letters, digits and underscores, such as `DRAFT_API_02`. CI can use it to prove that the case ran.
7. **Write the plan** with the [template](assets/plan.md). Save it as `docs/testing/plans/<feature>.md` if the project has `docs/testing/` or the user wants a file. The next chats can then start from it.

For a browser case, `/qa-browser` writes the steps when it builds the test.

## Acceptance tests

They show the product owner that the ticket is done. They need no suite of their own.

- Every acceptance criterion has at least one case, and the plan names it. A criterion without a case is an open question.
- Test it at the level that shows it best. "Only editors can save" is an API test. "People see why a save was refused" needs the page.
- Write each result in words that the product owner uses, and let them agree before anyone writes the test.
- The product owner accepts, not Copilot and not the pipeline. Give them the cases with their results, in the evidence record of `qa-rules`.

## If the user has manual test cases

Say for each one whether to automate it and at which level, or why not. Automate what is repeated often, has a clear expected result and protects something important. Leave one-time checks, questions of taste and pages that still change every week to a person. Split long cases into independent tests, and name cases that check the same thing.

## Return

1. The plan, most serious case first
2. Open questions, and who can answer them
3. What this plan doesn't cover
4. The first test to write, with a prompt to paste into a new chat

See [a requirement turned into a plan](references/example.md).

## Example

`/qa-plan Two people open the same draft. If the second save is based on an old version, it must be refused, and nobody's work may be lost.`
