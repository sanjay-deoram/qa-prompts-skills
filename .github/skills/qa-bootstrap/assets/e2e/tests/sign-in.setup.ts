import { expect, test as setup } from '@playwright/test';
import { accounts, signedInAs, type Role } from '../accounts.ts';

for (const role of Object.keys(accounts) as Role[]) {
  setup(`sign in as ${role}`, async ({ request }) => {
    // CHANGE: how your application signs somebody in. If only the sign-in page can do it, take { page } and fill it in.
    const response = await request.post('/api/session', { data: accounts[role] });
    expect(response.status(), `sign-in as ${role}`).toBe(200);
    await request.storageState({ path: signedInAs(role) });
  });
}
