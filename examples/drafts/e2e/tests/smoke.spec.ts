import { accounts } from '../accounts.ts';
import { expect, test } from '../fixtures.ts';

// Smoke tests answer one question after a deployment: is it worth testing any further?
// They change no data, so they may run everywhere.
test.describe('Smoke', { tag: '@smoke' }, () => {
  test('SMOKE_01 the right build runs and reaches its database', async ({ request }) => {
    const version = (await (await request.get('/api/version')).json()) as { build: string };
    expect(version.build).toBe(process.env.API_BUILD ?? 'local');
    await expect(await request.get('/health')).toBeOK();
  });

  test('SMOKE_02 a person can sign in on the page', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('textbox', { name: 'User name' }).fill(accounts.editor.user);
    await page.getByRole('textbox', { name: 'Password' }).fill(accounts.editor.password);
    await page.getByRole('button', { name: 'Sign in' }).click();

    await expect(page.getByRole('heading', { name: 'New draft' })).toBeVisible();
  });
});
