# Test backlog

Riskiest first. One row is one task for one chat with Copilot and one pull request. Start the next chat with the prompt of the first open row. When the task is done, write "done" and the case IDs into the last column. New bugs and new risks go in where their risk belongs.

| | Task | Protects against | Prompt | Status |
|---|---|---|---|---|
| 1 | One test of each kind | Nobody can test anything | `/qa-bootstrap This repository has no tests. Set up unit, integration, component and browser tests.` | done: `DRAFT_RULE_01`, `DRAFT_API_03`, `DRAFT_UI_03`, `SMOKE_01`, `SMOKE_02` |
| 2 | Run them for every pull request | A broken change is merged | `/qa-ci Run our unit, integration, component and browser tests for every pull request.` | done: `qa-pr.yml` |
| 3 | The journey in the browser | The parts work alone but not together | `/qa-browser An editor changes the quantity of a draft with the keyboard alone and finds it after a reload. A reader sees it but can't change it.` | done: `DRAFT_E2E_03`, `DRAFT_E2E_04` |
| 4 | Two people save the same draft | Lost work | `/qa-api Test PUT /api/drafts/{id}. A save based on an old version returns 409 and changes nothing. Of ten saves at the same moment, exactly one is accepted.` | done: `DRAFT_API_02`, `DRAFT_API_04` |
| 5 | What people see when a save fails | Lost input | `/qa-mock Test web/src/app/drafts/draft-page.ts. After a 409 and after a 503 the typed quantity stays and a message says that nothing was saved. A double click saves once.` | done: `DRAFT_UI_01`, `DRAFT_UI_02`, `DRAFT_E2E_01` |
| 6 | Limits and new drafts | Wrong data in the warehouse | `/qa-api Test POST and PUT /api/drafts. Only 1 to 100 is stored. A new draft belongs to the person who is signed in.` | done: `DRAFT_API_01`, `DRAFT_API_05`, `DRAFT_UI_05` |
| 7 | The reminder | Missing or repeated emails | `/qa-unit Test DraftReminder: one email after seven days, and another try if the mail server failed. Then /qa-api: one failed email doesn't stop the others.` | done: `DRAFT_MAIL_01` to `DRAFT_MAIL_03` |
| 8 | The way to the sign-in page and back | People can't get in | `/qa-component Test the guard signed-in.ts. Without a sign-in, people land on the sign-in page and afterwards on the page that they wanted.` | done: `DRAFT_UI_07`, `DRAFT_UI_08` |
| 9 | Would the tests notice a fault? | Tests that prove little | `/qa-mutation Check draft-page.ts and QuantityPolicy.cs.` | done: 94% and 100% |
| 10 | Deleting a draft | Lost work, access by the wrong person | `/qa-api Test DELETE /api/drafts/{id}. An editor can delete a draft, a reader gets 403 and the draft is still stored.` | open |
| 11 | The check of the sign-in fails | People see an empty page and don't know why. `/qa-mutation` found this in `session.ts`. | `/qa-mock Test the guard signed-in.ts when GET /api/session answers 503. Today the page stays empty. Ask me first what people should see.` | open |
| 12 | How the job starts | Reminders stop and nobody notices | `/qa-plan The reminder job runs every hour. Which failures would stop it, and who would find out?` | open |
| 13 | Many people save at once | A slow page on busy days | `/qa-load Plan a load test for saving drafts.` | waits for the number of people |

## Dropped on purpose

| Task | Why |
|---|---|
| Tests for `Session.cs` beyond the sign-in itself | The accounts are made up. A real application uses the company's identity provider. |
| A browser test for every wrong quantity | `DRAFT_RULE_01`, `DRAFT_API_01` and `DRAFT_UI_03` cover them faster. |
