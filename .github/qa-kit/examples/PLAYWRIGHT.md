# From local exploration to a Playwright regression

Select `qa-browser`. Use Microsoft [Playwright CLI](https://github.com/microsoft/playwright-cli) to observe the UI. Write durable TypeScript assertions with [Playwright Test](https://playwright.dev/docs/best-practices). The [draft scenario](SCENARIO.md) is fictional. Adapt its paths, contracts, accessible names and time limits to approved requirements.

## 1. Find the controls

`/qa-explore Inspect the approved isolated draft fixture with playwright-cli. Identify Quantity and Save by role and name. Do not submit. Report observations and close your session.`

Follow [the exploration checks](../../skills/qa-explore/SKILL.md) first. The following commands assume an approved CLI on PATH, a disposable working directory, a unique session name and an already running, isolated synthetic app. Replace the example origin and session. Run one command at a time. The pilot owner must supply a running fixture with the approved origin. The Playwright Test routes in the next section exist only during that test and cannot serve a CLI session.

```sh
playwright-cli --version
playwright-cli --help
playwright-cli -s=qa-draft-73a2 open http://127.0.0.1:4200/drafts/d1
playwright-cli -s=qa-draft-73a2 snapshot
```

Read the inline snapshot or its local file. If it shows a spinbutton named **Quantity** and a button named **Save** with ref `e4`, verify the suggested locator. Use the current ref only. After navigation or a changed UI, take a new snapshot.

```sh
playwright-cli -s=qa-draft-73a2 generate-locator e4 --raw
```

Always close the owned session, including when the lookup fails.

```sh
playwright-cli -s=qa-draft-73a2 close
```

Example handoff to the spec author — “The editor exposed one Quantity spinbutton and one Save button. Try `page.getByRole('button', { name: 'Save', exact: true })`. No submission was made. Conflict behavior remains unverified.” Keep temporary refs and generated snapshot files out of the test.

## 2. Check keyboard recovery locally

`/qa-browser local-mocked — implement DRAFT_BROWSER_01. After a 409, retain 12 and focus Review conflict. Use the real local build and no live API.`

For this example only, assume the approved keyboard sequence goes from Quantity to Save with one Tab. The local spec serves the actual built UI files from disk at a synthetic origin and stubs just the draft API. Replace the explicit asset map with the reviewed build outputs, including hashed bundles and lazy chunks. Run in an isolated context with no other routes and deny network egress independently. HTTP routing alone cannot contain every transport.

```ts
import { test, expect } from '@playwright/test';

test.use({ serviceWorkers: 'block' });

test('DRAFT_BROWSER_01 conflict preserves input and moves focus @regression', async ({ context, page }) => {
  const origin = 'http://127.0.0.1:4200';
  const editor = origin + '/drafts/d1';
  const endpoint = origin + '/api/drafts/d1';
  const assets = new Map([
    [editor, 'dist/browser/index.html'],
    [origin + '/main.js', 'dist/browser/main.js'],
  ]);
  const unexpected: string[] = [];
  let puts = 0;
  await context.route('**/*', async route => {
    const request = route.request();
    const url = request.url();
    const method = request.method();
    const asset = assets.get(url);
    if (method === 'GET' && asset) return route.fulfill({ path: asset });
    if (url === endpoint && method === 'GET') {
      return route.fulfill({ json: { id: 'd1', quantity: 10, version: 7 } });
    }
    if (url === endpoint && method === 'PUT') {
      puts += 1;
      if (puts === 1) {
        return route.fulfill({ status: 409, json: { code: 'version_conflict' } });
      }
    }
    unexpected.push(method + ' ' + request.resourceType());
    return route.abort();
  });

  await page.goto(editor);
  const quantity = page.getByRole('spinbutton', { name: 'Quantity', exact: true });
  const save = page.getByRole('button', { name: 'Save', exact: true });
  await expect(quantity).toHaveValue('10');
  await quantity.fill('12');
  await quantity.press('Tab');
  await expect(save).toBeFocused();
  const [response] = await Promise.all([
    page.waitForResponse(r => r.url() === endpoint && r.request().method() === 'PUT'),
    page.keyboard.press('Enter'),
  ]);
  expect(response.status()).toBe(409);
  expect(response.request().postDataJSON()).toEqual({ quantity: 12, version: 7 });
  const alert = page.getByRole('alert');
  await expect(alert).toBeVisible();
  await expect(alert).toContainText('Draft changed');
  await expect(quantity).toHaveValue('12');
  await expect(page.getByRole('button', { name: 'Review conflict', exact: true })).toBeFocused();
  expect(puts).toBe(1);
  expect(unexpected).toEqual([]);
});
```

With the locked binaries on PATH, inspect the local config and hooks, type-check using the project's test tsconfig, and adapt these commands. Confirm the expected ID and project appear exactly once before running.

```sh
playwright test -c playwright.local.config.ts --project=chromium --grep DRAFT_BROWSER_01 --forbid-only --retries=0 --list
playwright test -c playwright.local.config.ts --project=chromium --grep DRAFT_BROWSER_01 --forbid-only --retries=0
```

In a throwaway fixture, simulate a response handler that resets the field to 10. Confirm the retained-value check fails, then restore the fixture and rerun. This proves sensitivity to lost input. Request counts cover only the observed interval. Check delayed retries in a controlled lower layer. Verify actual persistence separately.

## 3. Draft the protected journey offline

`/qa-browser real-qa — draft DRAFT_E2E_02 using independent editor contexts. No remote run. Report missing data and identity adapters.`

This separate spec requires a project-owned `editors` fixture. It supplies two distinct editor accounts in separate contexts, an owned draft at version 7, the editor path, the exact API URL and a strongly consistent reader of committed state for the same record. The fixture’s `readFresh()` must bypass stale caches and lagging replicas. Require [environment preflight](../../skills/qa-environment/SKILL.md), verified build identities and no business-path interception. Register cleanup before provisioning, close both contexts and report leaks even on failure. The example assumes B receives no live update, a successful write commits within five seconds and the rejected request finishes its transaction before replying. If the system queues writes, wait for a verified completion signal before the final read. If there is only an eventually consistent reader, report the persistence gap.

```ts
import { test, expect } from './fixtures/editors';

test('DRAFT_E2E_02 stale editor keeps work @regression', async ({ editors }) => {
  const { a, b, path, apiUrl } = editors;
  await Promise.all([a.goto(path), b.goto(path)]);
  const first = a.getByRole('spinbutton', { name: 'Quantity', exact: true });
  const second = b.getByRole('spinbutton', { name: 'Quantity', exact: true });
  await expect(first).toHaveValue('10');
  await expect(second).toHaveValue('10');
  await second.fill('12');
  await first.fill('11');
  await a.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(a.getByRole('status')).toHaveText('Saved');
  const persisted = { quantity: 11, version: 8 };
  await expect.poll(() => editors.readFresh(), { timeout: 5000 }).toMatchObject(persisted);

  const [rejected] = await Promise.all([
    b.waitForResponse(r => r.url() === apiUrl && r.request().method() === 'PUT'),
    b.getByRole('button', { name: 'Save', exact: true }).click(),
  ]);
  expect(rejected.request().postDataJSON()).toEqual({ quantity: 12, version: 7 });
  expect(rejected.status()).toBe(409);
  await expect(b.getByRole('alert')).toBeVisible();
  await expect(b.getByRole('alert')).toContainText('Draft changed');
  await expect(second).toHaveValue('12');
  expect(await editors.readFresh()).toMatchObject(persisted);
});
```

A server that commits 12 before returning 409 must fail the strong read. An immediate read cannot exclude a later overwrite. Check delayed retries with a controlled clock or completion barrier. Verify the accepted event count and eventual side effects at the [API and persistence layer](DOTNET.md). This ordered example leaves simultaneous transactions untested.

## Optional provider tools for maintainers

These are separate setup decisions. The kit installs neither tool. Review the pinned releases and generated changes in a disposable workspace before adopting any files.

- Microsoft's [CLI skill](https://playwright.dev/agent-cli/skills) can be staged with `playwright-cli install --skills=agents`. It initializes a workspace and writes `.agents/skills/playwright-cli`. Check browser provisioning, update checks, tool permissions and version alignment before use.
- The [Playwright Test Agents](https://playwright.dev/docs/test-agents) generator `playwright init-agents --loop=vscode` can write agent definitions, a seed test, MCP configuration **and a GitHub Actions workflow**. Review every file again after upgrades. Keep unapproved workflows and servers disabled. The planner can run setup and fixtures. Restrict it to an approved local seed. Review its Markdown plan against requirements before using the generator. Treat generated tests as drafts.
- The upstream healer can edit tests and mark unresolved failures with `test.fixme()`. This kit requires preserving failures for `qa-reviewer` and `/qa-triage`. Never silently accept changed expectations or skipped cases.
- For additional fixture, multi-context and flakiness patterns consult [Currents](https://github.com/currents-dev/playwright-best-practices-skill), a community supplement. Check each pattern against the installed Playwright version and [operating rules](../RULES.md).
