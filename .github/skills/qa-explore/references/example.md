# Example: two people edit the same draft

**Question:** does anyone lose work when two people edit the same draft?

**Requirement:** a save based on an old version is refused, and nobody's work may be lost.

You can repeat this with the practice application in this kit's repository. Start it with a fault switched on:

```sh
cd examples/draft-editor
BUG=lost-input node server.mjs
```

In PowerShell, run `$env:BUG = 'lost-input'` first and then `node server.mjs`.

## Exploring

Each named session is a separate person. The output is shortened.

```sh
playwright-cli -s=anna open http://127.0.0.1:4300
# - Page URL: http://127.0.0.1:4300/drafts/ec963f9e
playwright-cli -s=ben open http://127.0.0.1:4300/drafts/ec963f9e
playwright-cli -s=ben snapshot
#   - spinbutton "Quantity" [required] [ref=e4]: "10"
#   - button "Save" [ref=e5]

# Ben saves first.
playwright-cli -s=ben fill e4 11
playwright-cli -s=ben click e5
playwright-cli -s=ben snapshot
#   - status [ref=e6]: Saved

# Anna still has the old version open.
playwright-cli -s=anna fill e4 12
playwright-cli -s=anna click e5
playwright-cli -s=anna snapshot
#   - spinbutton "Quantity" [required] [ref=e4]: "10"
#   - alert [ref=e6]: Someone else changed this draft
playwright-cli -s=anna requests
# 4. [PUT] http://127.0.0.1:4300/api/drafts/ec963f9e => [409] Conflict

playwright-cli -s=ben reload
playwright-cli -s=ben snapshot
#   - spinbutton "Quantity" [required] [ref=f1e4]: "11"

playwright-cli -s=anna close
playwright-cli -s=ben close
```

## Report

| Tried | What happened | Requirement |
|---|---|---|
| Ben saves 11 | Saved, and still 11 after a reload | Met |
| Anna saves 12 on the old version | Refused with 409 and a message | Met |
| Anna looks at her quantity | The field went back to 10. Her 12 is gone. | **Not met** |

**Locators for tests**

| Element | Locator |
|---|---|
| Quantity | `getByRole('spinbutton', { name: 'Quantity' })` |
| Save | `getByRole('button', { name: 'Save' })` |
| Message after a refused save | `getByRole('alert')` |

**Bug: a refused save deletes what the user typed**

| | |
|---|---|
| Requirement and source | Nobody's work may be lost (the requirement above) |
| Effect on users | They have to remember and retype their change |
| How often it happens | Every time, 1 of 1 tries |
| Address, build and browser | `http://127.0.0.1:4300`, local copy, Chromium |

1. Open the same draft in two browsers.
2. Save 11 in the first.
3. Type 12 in the second and select Save.

**Expected:** the message appears and the field still shows 12.
**What happened:** the message appears and the field shows 10, the quantity from when the page was opened.

- **Ruled out:** Ben's change is safe. The stored quantity is still 11.
- **Not checked:** other browsers, and a save that fails because the service is down.
- **Test that should catch it:** `DRAFT_E2E_01`, in the browser. Type 12, get refused, and check that the field still shows 12.

**Next step:** `/qa-browser Write DRAFT_E2E_01 from this report.`
