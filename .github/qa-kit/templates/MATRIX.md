# Risk and test matrix

| Requirement and source | Failure and consequence | Priority | Preconditions and actor | Action | Expected and forbidden effects | Layer and stable test ID | Lane | Evidence and gap | Owner |
|---|---|---|---|---|---|---|---|---|---|
| Example R2 | Stale write destroys newer value | P0 provisional | A and B hold v7 | A saves then B saves | B sees 409, A survives, one accepted change | API DRAFT_API_02 | PR | planned | team |

For each high-risk row record the independent reviewer, failure sensitivity check, remaining uncertainty and linked hazard where applicable. Separate observed behaviour from requirements.
