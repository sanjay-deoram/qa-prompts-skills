# Example: from a ticket to a test plan

```text
/qa-plan Plan the tests for this ticket. Ask if something important is missing.

People can change the quantity of a draft.
1. Only whole numbers from 1 to 100 are allowed.
2. If someone else has saved in the meantime, the save is refused, and nobody's work may be lost.
3. Only editors can save. Readers can look.
```

Copilot saves the plan as `docs/testing/plans/saving-a-draft.md`. The file and all its tests are in `examples/drafts` in this kit's repository. The plan starts with the source and the three acceptance criteria. Then it says:

## Cases

Most serious first. The ID is also in the name of the test, so a search finds it.

| Case ID | Priority | Criterion | What could go wrong | Expected, and what must not happen | Level |
|---|---|---|---|---|---|
| `DRAFT_API_02` | P0 | 2 | An old version overwrites a newer one | 409. The stored draft doesn't change. | `/qa-api` |
| `DRAFT_API_04` | P0 | 2 | Two saves at the same moment are both accepted | Exactly one is accepted. All others get 409. | `/qa-api` |
| `DRAFT_API_03` | P0 | 3 | A reader saves by calling the API directly | 403 and nothing is stored. The same reader can still read the draft. | `/qa-api` |
| `DRAFT_UI_01` | P0 | 2 | The page clears the field after a refused or failed save | The typed quantity stays, with a message | `/qa-mock` |
| `DRAFT_E2E_01` | P0 | 2 | The page and the server disagree about a refused save | A message appears, the field still shows the user's quantity, and the other person's save is kept | `/qa-browser` |
| `DRAFT_RULE_01` | P1 | 1 | The limit is off by one | 0 and 101 are refused, 1 and 100 are allowed | `/qa-unit` |
| `DRAFT_API_01` | P1 | 1 | The API doesn't use the rule | 0 and 101 are refused and not stored, 1 and 100 are stored | `/qa-api` |
| `DRAFT_UI_03` | P1 | 1 | The user can't see what is wrong, or can't recover | A message on leaving the field. Correcting the quantity removes it and allows saving. | `/qa-component` |
| `DRAFT_UI_02` | P1 | 2 | A double click saves twice, or the user's own next save is refused | One request for a double click. "Saved" appears, and a second save in a row works. | `/qa-mock` |
| `DRAFT_E2E_03` | P1 | 1 | The form can't be used without a mouse | Type and save with the keyboard alone. A reload shows the new quantity. | `/qa-browser` |
| `DRAFT_UI_04`, `DRAFT_E2E_04` | P2 | 3 | A reader sees a field and a button that never work | The reader sees the quantity and no Save button | `/qa-component`, `/qa-browser` |

Losing work is checked at three levels, because it can go wrong in three places: in the server's storage, in how the page handles the answer, and in the two together. The limits need only a few fast tests and no browser.

## Open questions

| Question | Why it matters | Who can answer |
|---|---|---|
| After a refused save, can the user load the newer version and keep their own quantity? | The ticket doesn't say how the user gets out of this situation. | Product owner |
| What should the API answer to 2.5? | Today it is a 400 without the code `invalid_quantity` that 0 and 101 get. | API team |
| How many people save at the busiest time? | Without a number, a load test has no goal. | Product owner |

## Not covered

- Phones, slow connections and other browsers
- What an editor does after a conflict, until the first question is answered

## First test to write

This comes in the answer, not in the file. `DRAFT_API_02` is first, because it protects stored data:

```text
/qa-api Write DRAFT_API_02 from docs/testing/plans/saving-a-draft.md. Run it and show me the results.
```
