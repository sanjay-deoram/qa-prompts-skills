# A worked change across the stack

An example specification for practice. All names and requirements are fictional. Use the same sequence with your approved ticket and real paths. The code excerpts target an existing application and omit its domain implementation. They are not standalone test projects.

## R1 quantity limits and R2 stale saves

A draft has a unique ID, integer quantity 1–100 and a numeric version. Two authorized editors both read quantity 10 at version 7. The first saves 11. A second save of 12 using version 7 must be rejected. The first update persists at version 8. Only one accepted-save event exists. The second editor must see a conflict and keep the unsaved 12. No automatic overwrite.

`PUT /api/drafts/{id}` takes `{"quantity":12,"version":7}`. A valid update returns 200 with the new state. A stale one returns 409 and `{"code":"version_conflict"}`. A read-only user cannot update an existing draft. The example contract requires 403 and no new event. Do not assume these codes in another system.

| Risk | Discriminating case | Evidence | Where |
|---|---|---|---|
| Off-by-one | 0, 1, 100, 101 plus a fractional UI value | Independent expected values | TypeScript and C# unit |
| Pending double submit | Hold the first response and click again | One request while pending | Angular HTTP integration |
| UI erases work | Return a realistic 409 | Conflict and unsaved 12 retained | Angular and selected browser check |
| Server returns 409 after writing | Force ordered stale save | Independent fresh read shows 11 at v8 and one event | xUnit integration |
| Role control only in UI | Known read-only identity tries to update existing record | 403, unchanged record and event count | xUnit integration |
| Broken wiring | Use two distinct QA editor accounts | Browser results plus independent readback | Protected Playwright |
| Concurrent transactions | Release both operations together in an isolated DB test | One winner and one conflict, one transition and event | Separate integration test |

An ordered stale write is deterministic. It does not establish transaction safety under true simultaneous execution. For that claim coordinate two independent transactions, verify both read the old state, then allow completion with a bounded timeout. Accept either valid winner and verify only its value survived. If the application offers no reliable synchronization seam, report the coverage gap. Do not force overlap with sleeps.

## Practical sequence

1. With `qa-planner`, run `/qa-audit Trace the draft editor from route to storage. Inventory existing tests and commands.` Verify the inventory, then attach this requirement for `/qa-plan`. Inspect the actual API with `/qa-contract`.
2. If projects are missing, select the appropriate implementation agent. Use `/qa-bootstrap` once per target. Approve dependencies separately. Establish one meaningful green test with a verified negative control.
3. With `qa-angular`, follow [Angular](ANGULAR.md). With `qa-dotnet`, follow [.NET](DOTNET.md). Add a rejected-save and authorized success pair. A mocked response alone cannot prove server behaviour.
4. With `qa-browser`, follow [Playwright](PLAYWRIGHT.md). Prove the local response handling first. For the real journey use `qa-planner` and `/qa-environment` with sanitized evidence and the separate authorized workflow.
5. With `qa-ci`, configure [the CI templates](../ci/README.md). With `qa-reviewer` in a fresh chat, attach the diff, requirement and sanitized run record. Ask which broken implementation still passes. Get independent human review.

### Second example for an existing defect

A dashboard keeps showing results from an old filter when responses arrive out of order. Confirm the requirement that the latest selected filter wins. Ask `qa-angular` to use `/qa-http` and trigger A, then B. If the app cancels A, prove cancellation and flush B. Otherwise flush B then A and assert only B remains visible. Do not flush a cancelled request. Ask `qa-planner` for `/qa-regression` on shared search consumers. If the backend only returns the requested filter correctly and the defect is entirely client-side, add no redundant backend case. Request an API check if query binding or filtering is also changing.

## One test-first cycle

Assume R1 requires accepting 100 and the approved public function is `isValidQuantity`. This example uses the public export from [the disposable Vitest fixture](VITEST.md). For practice, start with the faulty `< 100` variant in that fixture only. Select `qa-angular` and attach the actual module path and local test target.

```text
/qa-tdd Write only the R1 boundary test for exactly 100. The current defect rejects 100. Run only this case in the approved isolated Vitest target, then hand the result to the developer. No product edits.
```

```ts
import { expect, it } from 'vitest';
import { isValidQuantity } from './demo';

it('DRAFT_LIMIT_01 accepts the maximum quantity', () => {
  expect(isValidQuantity(100)).toBe(true);
});
```

The following results are illustrative. Record the actual revisions, commands and outputs from your project.

| Stage | Evidence | Decision |
|---|---|---|
| Faulty revision | One selected case. Expected true, received false at the boundary assertion. | Send the case to the developer. Keep the expectation unchanged. |
| Fixed revision | Same case and input pass on the first attempt. | Run related cases, then consider 101 as the next independent risk. |
| Alternative outcome | The module fails to import, or the filter selects zero cases. | Correct setup or discovery. The rule is still untested. |

A regression test for the upper bound can pass while fractions are accepted. Use [Vitest examples](VITEST.md) to plan additional partitions. For a defect in server persistence, move the same cycle to the [API boundary](DOTNET.md).
