# Example: a strategy for an application without tests

```text
/qa-strategy Plan the testing of this application. It has no tests. Two people often edit the same draft,
and lost work is the worst that can happen. One QA engineer has eight weeks.
```

The finished files are in `examples/drafts/docs/testing` in this kit's repository. They show the application after the first weeks, so most tasks there are done.

## Questions first

Copilot starts with the scan of `/qa-audit`. Then it asks only what no code can tell:

| Question | Answer |
|---|---|
| Which journeys must never break? | Sign in, open a draft, change it, save it and find it again |
| What else would hurt people, besides lost work? | A reader changes a draft. Owners get no reminder, or one every hour. |
| Which test environments and accounts exist? | None. Everything runs on a laptop, with made-up accounts. |
| Who writes tests? | The QA engineer those for the old code. Developers those for their own changes. |
| Who accepts results, and how many people save at the same time? | The product owner. Nobody knows the number yet. |

## The strategy

The risks come first, because they decide everything else:

| Risk | Who is hurt | How likely, and why | Protected by |
|---|---|---|---|
| One person's change overwrites another's | Editors lose work and don't know it | Likely. Two people often edit the same draft. | `DRAFT_API_02`, `DRAFT_API_04`, `DRAFT_E2E_01` |
| A reader changes a draft | The owner | Possible. Every new endpoint needs the rule again. | `DRAFT_API_03` |
| Somebody loses what they typed because a save failed | Everyone who saves | Likely. It happens with every lost connection. | `DRAFT_UI_01` |
| Owners get no reminder, or one every hour | Owners | Possible. The mail server fails sometimes. | `DRAFT_MAIL_01` to `DRAFT_MAIL_03` |
| A quantity that isn't allowed is stored | The warehouse | Unlikely, but nobody would notice | `DRAFT_RULE_01`, `DRAFT_API_01`, `DRAFT_UI_03` |

Every kind of test in the next table protects against at least one of these risks. A kind that no risk needs is left out:

| Kind | Answers for us | Where | Runs | Required to merge |
|---|---|---|---|---|
| Unit | Are the rules for quantities and reminders right? | `tests/Drafts.UnitTests` | every pull request | Yes |
| Integration | Who may save what, and what is stored? With the real PostgreSQL. | `tests/Drafts.IntegrationTests` | every pull request | Yes |
| Component | What do people see for every answer of the server? | next to the code in `web/src/app` | every pull request | Yes |
| End-to-end | Does the journey work with all parts together? | `e2e/tests` | every pull request | Yes |
| Smoke | Is the right build running, with its database, and can people sign in? | `e2e/tests/smoke.spec.ts` | after every deployment | It stops the release |
| Mutation | Do the tests notice faults in the code that saves drafts? | `web`, `tests/Drafts.UnitTests` | every week | No |

**What we don't test, and why**

- Load, because nobody has said yet how many people will use it at the same time.
- Firefox and Safari. All users have the company's Chrome.
- The accounts in `Session.cs`. They stand in for the identity provider of a real company.

## The backlog

One row is one chat and one pull request. These are 6 of its 13 rows:

| | Task | Protects against | Prompt | Status |
|---|---|---|---|---|
| 1 | One test of each kind | Nobody can test anything | `/qa-bootstrap This repository has no tests. Set up unit, integration, component and browser tests.` | done: `DRAFT_RULE_01`, `DRAFT_API_03`, `DRAFT_UI_03`, `SMOKE_01`, `SMOKE_02` |
| 3 | The journey in the browser | The parts work alone but not together | `/qa-browser An editor changes the quantity of a draft with the keyboard alone and finds it after a reload. A reader sees it but can't change it.` | done: `DRAFT_E2E_03`, `DRAFT_E2E_04` |
| 4 | Two people save the same draft | Lost work | `/qa-api Test PUT /api/drafts/{id}. A save based on an old version returns 409 and changes nothing. Of ten saves at the same moment, exactly one is accepted.` | done: `DRAFT_API_02`, `DRAFT_API_04` |
| 5 | What people see when a save fails | Lost input | `/qa-mock Test web/src/app/drafts/draft-page.ts. After a 409 and after a 503 the typed quantity stays and a message says that nothing was saved. A double click saves once.` | done: `DRAFT_UI_01`, `DRAFT_UI_02`, `DRAFT_E2E_01` |
| 7 | The reminder | Missing or repeated emails | `/qa-unit Test DraftReminder: one email after seven days, and another try if the mail server failed. Then /qa-api: one failed email doesn't stop the others.` | done: `DRAFT_MAIL_01` to `DRAFT_MAIL_03` |
| 10 | Deleting a draft | Lost work, access by the wrong person | `/qa-api Test DELETE /api/drafts/{id}. An editor can delete a draft, a reader gets 403 and the draft is still stored.` | open |

Every prompt works in a new chat, because it names the file or the endpoint, the case and the expected result. Compare that with "write tests for the API". Copilot would then read the whole API, guess what matters, and guess the expected results.

**Dropped on purpose**

| Task | Why |
|---|---|
| Tests for `Session.cs` beyond the sign-in itself | The accounts are made up. A real application uses the company's identity provider. |
| A browser test for every wrong quantity | `DRAFT_RULE_01`, `DRAFT_API_01` and `DRAFT_UI_03` cover them faster. |
