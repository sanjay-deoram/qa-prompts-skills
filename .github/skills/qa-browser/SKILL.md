---
name: qa-browser
description: "Write, fix or run end-to-end and system tests in the browser with Playwright: user journeys, keyboard use, accessibility, visual checks, other browsers, phones, sign-in and several users, on this computer or in a test environment. Use when a test needs a real browser, when a Playwright test fails, or to automate a test plan or a manual test case."
argument-hint: "[journey, case ID, manual test case or failing test] [expected result]"
---
# Test a journey in the browser

Load `qa-rules` first, unless it is already loaded.

Keep browser tests for a few important journeys, and for keyboard use, focus and layout. Test the edge cases of a rule with `/qa-unit` or `/qa-api`, and errors with `/qa-mock`.

## Read first

- The project's `fixtures.ts`, one test, and the page object that you need. If there are none: [the example](references/example.md). No Playwright yet? `/qa-bootstrap e2e` sets it up.

## Steps

1. **Take the case from the plan,** the ticket or the manual test. If nobody has agreed the result, ask.
2. **Write the test from the code.** The template of the page shows the labels, roles and texts that Playwright needs. Locators go into the page object, data into a fixture, checks into the test. This costs far fewer credits than looking at the page for every step.
3. **Run only the new test.** If a locator isn't found, read the file `error-context.md` that the message names. It shows the page at that moment. Correct the locator from there.
4. **Open the live page only if that isn't enough,** for example because a widget draws its own elements. Follow [the live page](references/live-page.md).
5. **Check what was saved** by reloading the page or reading it through the API. A message on the screen doesn't prove it.
6. **See the test fail** once, then run the suite once.

## Open only when needed

All of these are chapters of `playwright-best-practices`:

| Topic | Chapter |
|---|---|
| Locators and waiting, for the first test of a project | `core/locators.md`, `core/assertions-waiting.md` |
| Fixtures, page objects and test data | `core/fixtures-hooks.md`, `architecture/pom-vs-fixtures.md`, `core/test-data.md` |
| Sign-in and roles | Search `advanced/authentication.md`. It is long. |
| Several users, tabs or windows | `advanced/multi-user.md`, `advanced/multi-context.md` |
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

## System tests in a test environment

The same tests check the deployed system before a release. Nothing is replaced, so they also find a wrong setting, a missing database change or a blocked address:

```sh
BASE_URL=https://test.example npx playwright test --grep @regression
```

- The address must be in the project facts under "Allowed test targets". Passwords come from environment variables, never from the chat.
- Run the smoke tests first. They show that the right build is running. See `/qa-smoke`.
- Each test creates its own data and removes it. Leave tests with mocks out, because they test nothing that was deployed.
- For the acceptance of a ticket, run its case IDs: `--grep "DRAFT_E2E_01|DRAFT_E2E_03"`. The product owner decides from the result.

## When a test fails

Read the message and `error-context.md`, then decide what is wrong: the test, its data or the application.

- **The requirement wins over the application.** If the page contradicts an agreed result, keep the failing test and report a possible bug. Correct the test only for wording and details that nobody has agreed.
- It fails now and then, or only in CI: `/qa-triage`.
- Somebody has confirmed the bug, but the fix has to wait: mark the test with `test.fail` and link the issue. It turns red as soon as the bug is fixed. `/qa-ci` explains what else to change.

## Watch for

- Never wait with `waitForTimeout()` or `networkidle`. Some chapters show them, but Microsoft's guide rules both out. Wait for something the user can see.
- Two people need two browser contexts. Two tabs share one sign-in.
- Saved logins contain live tokens. Keep `.auth/` and `.playwright-cli/` out of Git.
- An automated accessibility scan finds only some of the problems. Also test the journey with the keyboard alone.
- In WebKit on a Mac, Tab stops only at fields and menus, [as in Safari](https://support.apple.com/guide/safari/keyboard-shortcuts-and-gestures-cpsh003/mac). Press `Alt+Tab` there to reach buttons, checkboxes and links.
- Playwright tests WebKit, the engine of Safari, not Safari itself. A phone profile copies a phone's screen, touch and browser name, not the phone. Say so in the report.
- Playwright also has [agents that plan, write and repair tests](https://playwright.dev/docs/test-agents) through an MCP server. This skill uses the code and Microsoft's CLI instead, which [needs fewer tokens](https://github.com/microsoft/playwright-cli#playwright-cli-vs-playwright-mcp). If your team uses the agents, review what the healer changes. It is told not to ask, so it can change an expected value or skip a test.

## Example

`/qa-browser Two editors open the same draft and both save. The second one must see that somebody else changed it and keep what they typed. Also test the whole journey with the keyboard alone.`
