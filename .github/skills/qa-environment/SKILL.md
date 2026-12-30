---
name: qa-environment
description: "Check from the available records whether a shared QA or staging environment is ready for end-to-end tests. Use before running tests against a shared environment, or when it is unclear which build is deployed there."
argument-hint: "[environment records] [journey to test]"
---
# Check that a shared environment is ready

Role: `qa-planner`. Load `qa-rules` first. Work from records the user gives you. Don't contact the environment.

## Checklist

| Needed | Proof to ask for |
|---|---|
| The right place | Exact address, confirmed as non-production. Redirects and connected services stay inside the test environment. |
| The right build | UI and API build IDs read from the running system, before and after the test run. A merged branch isn't proof of a deployment. |
| The right accounts | Made-up tenant, one account for each role and parallel worker, and no more access than the test needs. |
| No outside effects | Email, payments, notifications, scheduled jobs and webhooks are turned off or go to a sandbox. |
| No clashes | A booking or lock for the run, an agreed time and load, and nobody deploying during it. |
| Recovery | Clean-up after a crash, someone to call, and how long reports are kept. |

## Return

1. Each line as **ready**, **not ready** or **unknown**, with its source, who can fix it and how
2. What can run now, what is blocked and what can be tested locally instead

An unknown build blocks any claim about that build. A ready environment doesn't give permission to run. That comes from its owner and the QA project facts.

See [an environment with an unknown API build](references/example.md).

## Example

`/qa-environment The UI build matches the release, but nobody knows which API build is deployed. What can we still test?`
