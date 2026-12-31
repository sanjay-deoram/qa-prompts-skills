# Test design checklist

Use it to find cases, not to test everything in it. Keep a case if it could really happen here and somebody would care.

## 1. Choose a technique

These are standard techniques. All of them except pairwise testing belong to the [ISTQB Foundation Level](https://istqb.org/certifications/certified-tester-foundation-level-ctfl-v4-0/).

| If the requirement has | Use | Example |
|---|---|---|
| a limit | **Boundary value analysis:** each edge, and the value next to it | 1 to 100: test 0, 1, 100 and 101 |
| groups that are treated the same | **Equivalence partitioning:** one value from each group, including the wrong ones | Editor, reader, signed out |
| several conditions together | **Decision table testing:** one case for each combination that matters | Editor and old version: refused. Editor and new version: saved. |
| a status that changes | **State transition testing:** each allowed step, and a step that is forbidden | A paid order can't be cancelled |
| many settings that can be combined | **Pairwise testing:** every pair once instead of every combination | Browser, language and role |
| experience with similar bugs | **Error guessing:** the list below | |

## 2. Edge cases

| Look at | Try |
|---|---|
| Numbers | Zero, negative, decimals, very large, `1e2`, a comma instead of a point |
| Money | Rounding of half a cent, a total compared with the sum of its lines, another currency |
| Missing values | Empty, only spaces, null, the field left out, the wrong type |
| Text | The longest allowed and one more, emoji, accents, quotes, `<b>`, spaces at the start and end |
| Dates and times | The last day of the month, 29 February, the change to summer time, just before midnight in another time zone |
| Lists | None, one, exactly one page, one more than a page, two equal entries, the last one deleted |
| Files | Empty, too large, the wrong type with the right ending, the same name twice |
| Permissions | Signed out, signed in without permission, somebody else's record, a session that ends halfway |
| Twice | A double click, the same request again, Back after saving, a reload halfway |
| At the same time | Two people, two tabs, two runs of the same job |
| Order | Answers that arrive in the wrong order, a step that is skipped by opening its address |
| Devices | The keyboard alone, a small screen, 200% zoom, another browser, another language |

## 3. Errors

Every rule that can be broken and every service that can fail needs an answer to four questions:

| Question | A good answer | Test with |
|---|---|---|
| What does the user see? | What went wrong and what to do now, without technical terms | `/qa-mock`, `/qa-component` |
| What is stored? | Nothing, or everything. Never half. | `/qa-api` |
| How do they go on? | What they typed is still there, and they can try again without doing it twice | `/qa-mock`, `/qa-browser` |
| Who finds out? | A log entry or an alarm, without personal data | `/qa-unit`, `/qa-api` |

Test at least these ways to fail: refused (400, 403, 409), broken (500, 503), no connection, and no answer in time.
