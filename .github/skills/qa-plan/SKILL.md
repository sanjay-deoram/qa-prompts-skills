---
name: qa-plan
description: "Turn a requirement, ticket or user story into a short test plan based on risk: what could go wrong, the cases that would catch it and the cheapest level for each. Use when asked what to test, for test cases or scenarios, for edge cases or for a test strategy."
argument-hint: "[requirement or ticket] [relevant files]"
---
# Plan the tests for a change

Role: `qa-planner`. Load `qa-rules` first. Read and search only.

## Steps

1. **Write down the rules.** List what must happen and what must never happen, with the source of each. If the ticket is silent and the answer changes a result, ask. Don't take the answer from the code, because the code may contain the bug.
2. **Look for ways to break each rule.** Try values on, just below and just above a limit. Try empty, missing and null. Consider a user without permission, the same action twice, out-of-date data, responses in the wrong order and a dependency that fails or times out. Keep the ones that could really happen here. If several conditions combine, make a decision table.
3. **Choose the cheapest level that would catch each failure:**

   | The failure would be in | Test with | This level can't show |
   |---|---|---|
   | a rule or calculation | `/qa-vitest` or `/qa-xunit` | that the rule is used |
   | a component, form or route | `/qa-angular` | layout, focus or a real server |
   | how the client sends requests or handles responses | `/qa-http` | that the server behaves that way |
   | input binding, permissions, storage or simultaneous updates | `/qa-api` | what the user sees |
   | the page and server together, keyboard use or focus | `/qa-browser` | every edge case, because it is slow |

   Cover edge cases at the lower levels and keep the browser for a few journeys.
4. **Rank the cases.** Use the team's scale. If there is none, use P0 for lost data, access by the wrong person or a wrong critical result, P1 for a broken main journey and P2 for the rest.
5. **Give each case an ID** of capital letters, digits and underscores, such as `DRAFT_API_02`. CI can use it to prove that the case ran.
6. **For browser cases, add the steps** in Microsoft's plan format: `playwright-cli` → `references/test-generation.md`, section 1.4. `/qa-browser` saves them in `specs/` and generates the tests from there.

## Return

1. The [test matrix](assets/test-matrix.md), most serious first
2. Open questions, and who can answer them
3. What this plan doesn't cover
4. The first test to write, with its role and a prompt to paste

See [a requirement turned into a plan](references/example.md).

## Example

`/qa-plan Two people open the same draft. If the second save is based on an old version, it must be refused, and nobody's work may be lost.`
