# Example: an environment with an unknown API build

The user pastes what they know:

```text
/qa-environment The UI build matches the release, but nobody knows which API build is deployed. What can we still test?

Release: UI 4182, API 977
Address: https://qa.example.com, listed in our project facts
UI: /version.json says 4182
API: no information
Accounts: two editors with made-up names
Email: "goes to the sandbox", note from March
Booking: none
Clean-up: a job deletes drafts that start with e2e- every night
```

## Is it ready?

| Needed | State | Based on | Who can fix it, and how |
|---|---|---|---|
| The right place | Ready | The project facts allow this address | |
| UI build | Ready | `/version.json` says 4182 | Read it again after the run |
| API build | **Unknown** | No record | API team: the build number from the running service. A merged branch isn't proof. |
| Accounts | **Not ready** | Two editors, no reader | Environment owner: one reader account |
| No outside effects | **Unknown** | The note about email is nine months old | Platform team: the current mail setting |
| No clashes | **Not ready** | No booking | You: book a time and tell the teams that deploy |
| Recovery | Ready | The nightly job. Test drafts must start with `e2e-`. | |

## What you can do

| | Tests |
|---|---|
| **Against the shared environment now** | None. Email might reach real people, and someone could deploy during the run. |
| **After the email check and a booking** | A look around with `/qa-explore`. Its results belong to "UI 4182 with an unknown API" and say nothing about the release. |
| **After the API build is confirmed too** | `DRAFT_E2E_01` and `DRAFT_E2E_03` |
| **Also needs the reader account** | The journey of a read-only user |
| **On your own computer today** | All unit and API tests from the release commit, and the Playwright tests against a local build |

**Next step:** ask the API team for the running build. That unblocks the most tests. Ask them to publish it at an address such as `/api/version`, so that `check-target.sh` from `/qa-ci` can read it in every run.
