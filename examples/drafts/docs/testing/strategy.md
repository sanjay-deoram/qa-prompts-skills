# Test strategy for Drafts

Owner: the QA engineer of the team. Last reviewed: 30 December 2026.

People share drafts. An editor changes the quantity of a draft, a reader looks at it. A job reminds the owner by email when a draft hasn't been saved for seven days.

## What must never happen

| Risk | Who is hurt | How likely, and why | Protected by |
|---|---|---|---|
| One person's change overwrites another's | Editors lose work and don't know it | Likely. Two people often edit the same draft. | `DRAFT_API_02`, `DRAFT_API_04`, `DRAFT_E2E_01` |
| A reader changes a draft | The owner | Possible. Every new endpoint needs the rule again. | `DRAFT_API_03` |
| Somebody loses what they typed because a save failed | Everyone who saves | Likely. It happens with every lost connection. | `DRAFT_UI_01` |
| Owners get no reminder, or one every hour | Owners | Possible. The mail server fails sometimes. | `DRAFT_MAIL_01` to `DRAFT_MAIL_03` |
| A quantity that isn't allowed is stored | The warehouse | Unlikely, but nobody would notice | `DRAFT_RULE_01`, `DRAFT_API_01`, `DRAFT_UI_03` |

## Journeys that must always work

1. Sign in, open a draft, change its quantity, save it and find it again

## Which tests we write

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

## Rules for the team

- Every change brings its test, written by the person who makes the change.
- A failed check is repaired or reverted the same day.
- A test that fails now and then gets an owner and a date, and leaves the required checks until it is repaired.
- A case leaves `.github/qa/*.json` only together with its requirement.

## Phases

| Phase | Done when | Status |
|---|---|---|
| 1. One test of each kind in the pipeline | All kinds run for every pull request, and a wrong expected value stops the merge | Done |
| 2. The journey is protected | It runs for every pull request and after every deployment | Done |
| 3. The biggest risks are protected | Every risk above has a test that was seen failing | Done |
| 4. It stays that way | Coverage can't fall, required cases can't disappear, somebody owns every failure | Done. New risks go into the [backlog](backlog.md). |

## Decisions still open

| Question | Who decides |
|---|---|
| May an editor delete a draft that somebody else is editing? | Product owner |
| What should people see when the check of their sign-in fails? Today the page stays empty. | Product owner |
| How many people save at the busiest time, and how long may a save take? | Product owner |
