# Example: from a ticket to a test plan

```text
/qa-plan Plan the tests for this ticket. Ask if something important is missing.

People can change the quantity of a draft.
1. Only whole numbers from 1 to 100 are allowed.
2. If someone else has saved in the meantime, the save is refused, and nobody's work may be lost.
3. Only editors can save. Readers can look.
```

## The plan

Most serious first. The full [test matrix](../assets/test-matrix.md) has more columns.

| Case ID | Priority | Rule | What could go wrong | Expected, and what must not happen | Level |
|---|---|---|---|---|---|
| `DRAFT_API_02` | P0 | 2 | An old version overwrites a newer one | 409. The stored draft doesn't change. | `/qa-api` |
| `DRAFT_API_03` | P0 | 3 | A reader saves by calling the API directly | 403 and nothing is stored. The same reader can still read the draft. | `/qa-api` |
| `DRAFT_UI_01` | P0 | 2 | The page clears the field after a 409 | The typed quantity stays, with a message | `/qa-mock` |
| `DRAFT_E2E_01` | P0 | 2 | The page and the server disagree about a refused save | A message appears, the field still shows the user's quantity, and the other person's save is kept | `/qa-browser` |
| `DRAFT_RULE_01` | P1 | 1 | The limit is off by one, or 2.5 is accepted | 0, 101 and 2.5 are refused, 1 and 100 are allowed | `/qa-unit` |
| `DRAFT_API_01` | P1 | 1 | The API doesn't use the rule | 0 and 101 are refused and not stored, 1 and 100 are stored | `/qa-api` |
| `DRAFT_UI_03` | P1 | 1 | The user can't see what is wrong, or can't recover | A message on leaving the field. Correcting the quantity removes it and allows saving. | `/qa-component` |
| `DRAFT_E2E_02` | P1 | 2 | The service is down or the connection is lost, and the user thinks the draft was saved | "Not saved" appears and the typed quantity stays | `/qa-mock` |
| `DRAFT_UI_02` | P1 | 2 | The page doesn't take over the new version, so the user's next save is refused | "Saved" appears, and a second save in a row works | `/qa-mock` |
| `DRAFT_E2E_03` | P1 | 1 | The form can't be used without a mouse | Type and save with the keyboard alone. A reload shows the new quantity. | `/qa-browser` |
| `DRAFT_UI_04`, `DRAFT_UI_05` | P2 | 3 | A reader sees the editor, or an editor doesn't | The reader lands on the draft page. The editor sees the editor. | `/qa-component` |

Losing work is checked at three levels, because it can go wrong in three places: in the server's storage, in how the page handles the answer, and in the two together. The limits need only a few fast tests and no browser.

## Open questions

| Question | Why it matters | Who can answer |
|---|---|---|
| After a refused save, can the user load the newer version and keep their own quantity? | The ticket doesn't say how the user gets out of this situation | Product owner |
| Does a reader see a disabled Save button or none at all? | It changes what `DRAFT_UI_04` checks | Product owner |
| How many people edit drafts at the busiest time? | Without a number, a load test has no goal | Product owner |

## Not covered

- Two saves at exactly the same moment. The test sends one after the other. Overlapping requests need a way to hold both of them, so this has to be discussed with the API team.
- Phones, slow connections and other browsers.

## First test to write

`DRAFT_API_02`, because it protects stored data:

```text
/qa-api Write DRAFT_API_02.
A save based on an old version must return 409 and must not change the stored draft.
Run it and show me the results.
```
