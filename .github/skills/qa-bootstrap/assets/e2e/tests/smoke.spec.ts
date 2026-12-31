import { expect, test } from '../fixtures.ts';

// Smoke tests answer one question after a deployment: is it worth testing any further?
// They change no data, so they may run everywhere.
test.describe('Smoke', { tag: '@smoke' }, () => {
  test('SMOKE_01 the application answers', async ({ request }) => {
    // CHANGE: an address that also checks the database, such as the health check of ASP.NET Core
    await expect(await request.get('/health')).toBeOK();
  });

  test('SMOKE_02 a signed-in person sees the start page', async ({ openAs }) => {
    const page = await openAs('editor');
    await page.goto('/');

    // CHANGE: a heading that only a signed-in person sees
    await expect(page.getByRole('heading', { name: 'Welcome' })).toBeVisible();
  });
});
