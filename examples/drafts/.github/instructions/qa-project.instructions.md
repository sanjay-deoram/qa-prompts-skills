---
description: "QA project facts: map, test commands, allowed test targets and owners."
applyTo: "**"
---
# QA project facts

Every chat reads this file, so keep it short and correct it when something changes. Never put passwords, tokens or customer data here.

## Map

- `src/Drafts.Api`: ASP.NET Core API, .NET 10, Entity Framework Core, PostgreSQL. `src/Drafts.Domain`: its rules.
- `web`: Angular 22 without zone.js, Vitest 5
- `e2e`: Playwright 1.66
- Test strategy: `docs/testing/strategy.md`. Next tasks: `docs/testing/backlog.md`.

## Test commands

| Tests | Folder | Run all | Run one | CI job |
|---|---|---|---|---|
| Unit, C# | `.` | `dotnet test --project tests/Drafts.UnitTests` | add `--filter-class "*.QuantityPolicyTests"` or `--filter-method "*DRAFT_RULE_01*"` | `api` |
| Integration, C# (needs Docker) | `.` | `dotnet test --project tests/Drafts.IntegrationTests` | the same | `api` |
| Unit and component, TypeScript | `web` | `npx ng test --watch=false` | add `--include="**/draft-page.spec.ts"` | `web` |
| Browser | `e2e` | `npx playwright test` after `docker compose up --wait db` | add `--grep DRAFT_E2E_03` | `e2e` |
| Load | | none yet | | none |

Test runner of the .NET projects: Microsoft.Testing.Platform

## Allowed test targets

- Local: `http://localhost:4200` (page), `http://localhost:5080` (API)
- Shared environments: none
- Load tests: only on this computer

Production is never allowed.

## House rules

- Requirements are in: `docs/testing/plans/`
- Test IDs: area, type and number, such as `DRAFT_API_02`
- Priorities: P0 lost data, wrong person or wrong critical result. P1 broken main journey. P2 the rest.
