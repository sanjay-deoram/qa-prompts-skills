---
name: qa-browser
description: "Plan, write, fix or run end-to-end tests in the browser with Playwright: user journeys, keyboard use, accessibility, visual checks, other browsers, phones, sign-in and several users. Use when a test needs a real browser, when a Playwright test fails, or to automate a test plan or a manual test case."
argument-hint: "[journey, plan file, manual test case or failing test] [expected result]"
---
# Test a journey in the browser

Load `qa-rules`, `playwright-cli` and `playwright-best-practices` first.

Keep browser tests for a few important journeys, and for keyboard use, focus and layout. Test the edge cases of a rule with `/qa-unit` or `/qa-api`, and errors with `/qa-mock`.

## Steps

Follow Microsoft's plan, generate and heal workflow in `playwright-cli` → `references/test-generation.md`.

1. **Plan** (section 1). Write `specs/<feature>.plan.md` from the requirement or the manual test case. Give each scenario a line `**Case ID:** DRAFT_E2E_01`.
2. **Generate** (section 2). Walk through one scenario at a time in the live page, starting from the seed test. Write one test per file, start its title with the case ID, and turn every `expect` line into an assertion.
3. **Check what was saved** by reloading the page or reading it through the API. A message on the screen doesn't prove it.
4. **Run** the new test, then the suite.
5. **Show that the test can fail,** for example with a changed response or a faulty build.
6. **Heal** (section 3) one failure at a time. Find out whether the test, the data or the application is wrong before you change anything.

## What this kit adds to Microsoft's workflow

- **The requirement wins over the application.** Microsoft's guide lets you change the plan when the page behaves differently. Do that for wording and missing detail only. If the page contradicts an agreed result, keep the plan and the failing test, and report a possible bug.
- **Pause after the seed, not at its end.** After `attach`, `resume` runs the seed to its end, which closes the browser. Use `pause-at tests/seed.spec.ts:<line>` with a line in the test body. If the body is empty, use `step-over` until the page has loaded.
- **Name the session in every command:** `playwright-cli -s=tw-XXXX snapshot`.
- **Stop with `resume`.** The test then finishes, removes its data and stops the application. If you kill the process, the application can keep running and the next test run will use it.

## Read for the topic

| Topic | Chapter in `playwright-best-practices` |
|---|---|
| Locators and waiting | `core/locators.md`, `core/assertions-waiting.md` |
| Fixtures, page objects and test data | `core/fixtures-hooks.md`, `architecture/pom-vs-fixtures.md`, `core/test-data.md` |
| Sign-in and roles | `advanced/authentication.md` |
| Several users, tabs or windows | `advanced/multi-user.md`, `advanced/multi-context.md` |
| Mocked, slow or failing responses | `architecture/when-to-mock.md`, `advanced/network-advanced.md`, or use `/qa-mock` |
| Forms, uploads and downloads | `testing-patterns/forms-validation.md`, `testing-patterns/file-upload-download.md` |
| Dates and time | `advanced/clock-mocking.md` |
| Accessibility | `testing-patterns/accessibility.md` |
| Screenshots | `testing-patterns/visual-regression.md` |
| Phones and tablets | `advanced/mobile-testing.md` |
| Several browsers | `core/projects-dependencies.md` |
| Languages and formats | `testing-patterns/i18n.md` |
| How fast a page loads | `testing-patterns/performance-testing.md`. For many users at once, use `/qa-load`. |
| Security checks | `testing-patterns/security-testing.md` |
| Angular applications | `frameworks/angular.md` |
| Tests that fail now and then | `debugging/flaky-tests.md`, or use `/qa-triage` |

## Watch for

- Never wait with `waitForTimeout()` or `networkidle`. Some chapters show them, but Microsoft's guide rules both out. Wait for something the user can see.
- Call `page.route()` before the action that sends the request. A mocked response proves only what the page does with it. Use `/qa-api` to check that the server really answers like that.
- Saved logins contain live tokens. Keep `.auth/` and `.playwright-cli/` out of Git.
- An automated accessibility scan finds only some of the problems. Also test the journey with the keyboard alone.
- In WebKit on a Mac, Tab stops only at fields and menus, [as in Safari](https://support.apple.com/guide/safari/keyboard-shortcuts-and-gestures-cpsh003/mac). Press `Alt+Tab` there to reach buttons, checkboxes and links. Otherwise a keyboard test fails although the page is fine.
- Playwright tests WebKit, the engine of Safari, not Safari itself. A phone profile copies a phone's screen, touch and browser name, not the phone. Say so in the report, and suggest a real device where the difference matters.
- Mark a test `test.fixme` only after someone has confirmed the bug, and link the issue.
- PowerShell needs `$env:PLAYWRIGHT_HTML_OPEN = 'never'` on its own line, before the command.

## Playwright's own Test Agents

Playwright also comes with a [planner, a generator and a healer](https://playwright.dev/docs/test-agents) for VS Code. They use the same seed test and `specs/` folder as this skill, so a team can use both. To add them, run `npx playwright init-agents --loop=vscode`, and run it again after every Playwright update. It also adds an MCP server to `.vscode/mcp.json` and a GitHub workflow that prepares Copilot's cloud agent, so review all its files before you commit them.

Review what the healer changes. It is told not to ask questions, so it can change an expected value or skip a test with `test.fixme` when the application is really broken.

See [a journey from plan to passing test, with the faults it catches](references/example.md).

## Example

`/qa-browser Write the scenario DRAFT_E2E_01 from specs/saving-a-draft.plan.md and run it.`
