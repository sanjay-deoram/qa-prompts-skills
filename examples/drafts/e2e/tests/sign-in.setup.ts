import { expect, test as setup } from '@playwright/test';
import { accounts, signedInAs, type Role } from '../accounts.ts';

for (const role of Object.keys(accounts) as Role[]) {
  setup(`sign in as ${role}`, async ({ request }) => {
    const response = await request.post('/api/session', { data: accounts[role] });
    expect(response.status(), `sign-in as ${role}`).toBe(200);
    await request.storageState({ path: signedInAs(role) });
  });
}
