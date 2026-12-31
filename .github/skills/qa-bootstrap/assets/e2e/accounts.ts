/** One test account for each role. The passwords for a deployed environment come from the pipeline. */
// CHANGE: your roles, with the accounts that exist on your own computer. Never a real person's account.
export const accounts = {
  editor: { user: 'editor', password: process.env.QA_EDITOR_PASSWORD ?? 'made-up-editor' },
  reader: { user: 'reader', password: process.env.QA_READER_PASSWORD ?? 'made-up-reader' },
};

export type Role = keyof typeof accounts;

export const signedInAs = (role: Role) => `.auth/${role}.json`;
