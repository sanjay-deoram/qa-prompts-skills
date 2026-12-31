import { describe, expect, it } from 'vitest';
import { openPage } from '../../testing/open-page';

describe('Pages for people who are signed in', () => {
  it('DRAFT_UI_07 asks for a sign-in and then opens the page that the user wanted', async () => {
    const page = await openPage('/drafts/d1', null);
    expect(page.address()).toBe('/sign-in?next=%2Fdrafts%2Fd1');

    await page.type('User name', 'made-up');
    await page.type('Password', 'made-up-password');
    await page.click('Sign in');
    const signIn = page.server.expectOne({ method: 'POST', url: '/api/session' });
    expect(signIn.request.body).toEqual({ user: 'made-up', password: 'made-up-password' });
    signIn.flush({ user: 'made-up', role: 'editor' });
    await page.settle();

    page.server.expectOne('/api/drafts/d1').flush({ id: 'd1', quantity: 10, version: 7 });
    await page.settle();
    expect(page.address()).toBe('/drafts/d1');
    expect(page.heading()).toBe('Draft');
  });

  it('DRAFT_UI_08 explains a refused sign-in and stays on the page', async () => {
    const page = await openPage('/drafts/d1', null);
    await page.type('User name', 'made-up');
    await page.type('Password', 'wrong');

    await page.click('Sign in');
    page.server.expectOne({ method: 'POST', url: '/api/session' }).flush(null, { status: 401, statusText: 'Unauthorized' });
    await page.settle();

    expect(page.alerts()).toEqual(['The user name or password is wrong']);
    expect(page.address()).toBe('/sign-in?next=%2Fdrafts%2Fd1');
  });
});
