# Playwright TypeScript

Select `qa-browser`. Request `/qa-browser real-qa — draft DRAFT_E2E_02 using independent editor contexts. No remote run. Report missing data and identity adapters.`

## Real journey for a protected runner

This [scenario](SCENARIO.md) assumes a reviewed fixture called `editors`. It provisions a unique synthetic draft, two independent contexts and a fresh reader in the approved environment. It verifies build identity and role separation, supplies two pages, a relative path, and a cache-independent readback. Restrict all outbound targets. Register cleanup before partial provisioning. Verify ownership, close contexts and report leaks even on failure. Replace the example helper and locators with real evidence. This sample assumes B receives no live update before submitting.

```ts
import { test, expect } from './fixtures/editors';

test('DRAFT_E2E_02 stale editor keeps work @regression', async ({ editors }) => {
  const { a, b, path } = editors;
  await Promise.all([a.goto(path), b.goto(path)]);
  const first = a.getByRole('spinbutton', { name: 'Quantity' });
  const second = b.getByRole('spinbutton', { name: 'Quantity' });
  await expect(first).toHaveValue('10');
  await expect(second).toHaveValue('10');
  await second.fill('12');
  await first.fill('11');
  await a.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(a.getByRole('status')).toHaveText('Saved');
  await expect.poll(() => editors.readFresh()).toMatchObject({ quantity: 11, version: 8 });
  await b.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(b.getByRole('alert')).toContainText('Draft changed');
  await expect(second).toHaveValue('12');
  expect(await editors.readFresh()).toMatchObject({ quantity: 11, version: 8 });
});
```

Use a bounded polling timeout appropriate to the confirmed requirement. An immediate read does not rule out a future delayed overwrite. Check the documented retry window and committed side effects in controlled lower layers. Use an ordinary successful save as a separate smoke case.

## Mocked local alternative for browser-specific error handling

Select `qa-browser` and ask `/qa-browser local-mocked — implement keyboard recovery after a 409. Match the exact local endpoint and prove focus returns to the documented recovery control.`

Example fragment for a local fixture with isolated egress, a stubbed initial GET, service workers blocked and a reviewed loopback origin. Register this handler before navigation. No request should reach a real service. Playwright matches the most recently registered applicable route first, so plan the handler order.

```ts
const endpoint = new URL('/api/drafts/d1', localOrigin).href;
await page.route(endpoint, async route => {
  const method = route.request().method();
  if (method === 'GET') {
    await route.fulfill({ json: { id: 'd1', quantity: 10, version: 7 } });
    return;
  }
  if (method !== 'PUT') {
    await route.abort();
    throw new Error('Unexpected draft method');
  }
  await route.fulfill({ status: 409, json: { code: 'version_conflict' } });
});
await page.goto('/drafts/d1');
await page.getByRole('spinbutton', { name: 'Quantity' }).fill('12');
const save = page.getByRole('button', { name: 'Save', exact: true });
await save.focus();
const sent = page.waitForRequest(r => r.url() === endpoint && r.method() === 'PUT');
await save.press('Enter');
expect((await sent).postDataJSON()).toEqual({ quantity: 12, version: 7 });
await expect(page.getByRole('alert')).toContainText('Draft changed');
// Only when the approved keyboard requirement calls for this focus target.
await expect(page.getByRole('button', { name: 'Review conflict' })).toBeFocused();
```

The two tests answer different questions. The second cannot verify that the API protects data. Never carry the local mock into the real QA project.
