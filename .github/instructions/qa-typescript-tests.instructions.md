---
description: "Rules for TypeScript test files: Vitest, Angular and Playwright."
applyTo: "**/*.spec.ts,**/*.test.ts,**/*.e2e.ts,**/e2e/**/*.ts"
---
# TypeScript tests

- Load the matching skill before you change the file: `qa-browser` if it imports `@playwright/test`, `qa-http` if it tests HttpClient, `qa-angular` if it uses `TestBed`, and `qa-vitest` for everything else.
- Follow the test runner and the style that the project already uses.
- Take expected results from the requirement. Never change an expected value, skip a test or add a retry just to get a pass.
- Each test prepares its own data and works alone and in any order.
- Playwright: find elements the way a user does, with `getByRole` or `getByLabel`. Wait with `await expect(locator)`, never with `waitForTimeout` or `networkidle`.
- Angular: act, `await fixture.whenStable()`, then check what the user sees. Don't check private fields.
- If a test name starts with a case ID such as `DRAFT_UI_01`, keep the ID. CI may look for it.
