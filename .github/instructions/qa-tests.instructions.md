---
description: "Rules for test files: Playwright and C#."
applyTo: "**/*.spec.ts,**/*.test.ts,**/*.e2e.ts,**/e2e/**/*.ts,**/*Tests.cs,**/*Test.cs,**/*.Tests/**/*.cs,**/tests/**/*.cs"
---
# Test files

- Load the matching skill before you change the file: `qa-browser` for a Playwright test that opens a page, and `qa-api` for a test that sends HTTP requests without a browser. For the developers' unit and component tests, follow the style that the project already uses.
- Take expected results from the requirement. Never change an expected value, skip a test or add a retry just to get a pass.
- Each test prepares its own data and works alone and in any order.
- Check an exact result. For something that must not be saved, also read what was stored.
- Playwright: find elements the way a user does, with `getByRole` or `getByLabel`. Wait with `await expect(locator)`, never with `waitForTimeout` or `networkidle`.
- C#: use no `Thread.Sleep` and no shared static state. xUnit v2 and v3 differ, and so do the `dotnet test` commands for VSTest and Microsoft.Testing.Platform.
- If a test name starts with a case ID such as `DRAFT_API_02`, keep the ID. CI may look for it.
