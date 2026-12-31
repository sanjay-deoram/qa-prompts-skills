---
description: "Rules for test files: C#, TypeScript and k6."
applyTo: "**/*.spec.ts,**/*.spec.tsx,**/*.test.ts,**/*.test.tsx,**/*.e2e.ts,**/e2e/**/*.ts,**/*Tests.cs,**/*Test.cs,**/*.Tests/**/*.cs,**/tests/**/*.cs,**/k6/**/*.js,**/k6/**/*.ts"
---
# Test files

- Load the matching skill before you change the file:

  | The file | Skill |
  |---|---|
  | tests a function or a class | `qa-unit` |
  | renders one component or page, for example with `TestBed` | `qa-component` |
  | starts the API, or sends real HTTP requests without a browser | `qa-api` |
  | opens a page of the application with Playwright | `qa-browser` |
  | mostly replaces a server, a service or the clock | `qa-mock` |
  | is a k6 script | `qa-load` |

- Take expected results from the requirement. Never change an expected value, skip a test or add a retry just to get a pass.
- Each test prepares its own data and works alone and in any order.
- Check an exact result. For something that must not be saved, also read what was stored.
- C#: use no `Thread.Sleep`, no `DateTime.Now` and no shared static state. xUnit v2 and v3 differ, and so do the `dotnet test` commands for VSTest and Microsoft.Testing.Platform.
- Angular: after every action, `await fixture.whenStable()`, then check what the user sees.
- Playwright: find elements the way a user does, with `getByRole` or `getByLabel`. Wait with `await expect(locator)`, never with `waitForTimeout` or `networkidle`.
- k6: never start a script with more than one user on a shared environment before its owner has agreed.
- If a test name starts with a case ID such as `DRAFT_API_02`, keep the ID. CI may look for it.
