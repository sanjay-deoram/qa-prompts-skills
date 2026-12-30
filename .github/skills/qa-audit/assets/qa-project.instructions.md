---
description: "QA project facts: test commands, versions, allowed test targets and owners."
applyTo: "**"
---
# QA project facts

Checked by (name) on (date). Correct this file when a command or version changes. Never put passwords, tokens or customer data here.

## Test commands

| Tests | Folder | Run all | Run one | CI job |
|---|---|---|---|---|
| Unit and component, TypeScript | | | | |
| Unit, C# | | | | |
| API | | | | |
| Browser | | | | |
| Load | | | | |

## Versions

- Node.js, package manager, and Angular, React or Vue:
- Test runner for unit and component tests (Vitest, Jest or Karma):
- .NET SDK, xUnit version and test platform (VSTest or Microsoft.Testing.Platform):
- Playwright, and how Playwright CLI is installed:

## Allowed test targets

- Local: `http://localhost:`
- Shared environments: none

To allow a shared environment, add its address, what may be created or changed there, which test accounts to use, how to book it and whom to call. Production is never allowed.

- Load tests: only on this computer

To allow load on a shared environment, add the times, the highest number of users and who can stop the run.

## Test data

- Where test accounts and data come from:
- How tests clean up:

## House rules

- Where requirements live:
- Test ID format: area, type and number, such as `DRAFT_API_02`
- Priority scale:
- Cases that must run before a release:

## Contacts

- QA owner:
- Product owner:
- Test environment owner:
