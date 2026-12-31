---
description: "QA project facts: map, test commands, allowed test targets and owners."
applyTo: "**"
---
# QA project facts

Checked by (name) on (date). Every chat reads this file, so keep it short and correct it when something changes. Never put passwords, tokens or customer data here. Replace the text in brackets.

## Map

- [`src/Shop.Api`: ASP.NET Core API, .NET 10, SQL Server]
- [`web`: Angular 22, Vitest]
- Test strategy: [`docs/testing/strategy.md`]. Next tasks: [`docs/testing/backlog.md`].

## Test commands

| Tests | Folder | Run all | Run one | CI job |
|---|---|---|---|---|
| Unit, C# | | | | |
| Integration, C# | | | | |
| Unit and component, TypeScript | | | | |
| Browser | | | | |
| Load | | | | |

Test runner of the .NET projects: [VSTest or Microsoft.Testing.Platform]

## Allowed test targets

- Local: [`http://localhost:4200`]
- Shared environments: none [or for each one: address, what tests may create or change there, which test accounts, how to book it, whom to call]
- Load tests: only on this computer [or for a shared environment: times, highest number of users, who can stop the run]

Production is never allowed.

## House rules

- Requirements are in: []
- Test IDs: area, type and number, such as `DRAFT_API_02`
- Priorities: [P0 lost data, wrong person or wrong critical result. P1 broken main journey. P2 the rest.]
- Owners: [QA, product, test environment]
