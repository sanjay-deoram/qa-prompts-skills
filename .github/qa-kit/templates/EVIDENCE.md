# Execution record

- Requirement, source revision, hazard or defect, impact and owner
- Test commit, actual UI and API build IDs before and after, environment identity proof
- Tool versions, runner, project, command without secrets, filters, attempt, worker and seed
- Scope of real dependencies and fakes, test namespace, initial state, cleanup confirmation

| Case ID | Expected result | Negative control or historical failure | First result | Retry results | Evidence reference | Status and limitations |
|---|---|---|---|---|---|---|

- Discovered, selected, executed, passed, failed, skipped, flaky, blocked and missing mandatory IDs
- Outstanding defects, affected decisions, compensating evidence, approvals, expiry and next action
- Redacted evidence store, retention and independent reviewer

Report unavailable observations as unknown. A rerun never erases the original failure.

## Detection claim for a change

- Record the base and head, or base and reproducible patch reference for uncommitted work. Identify the test version, dependency lock, selected target and the approved provider guidance used.
- State the exact assertion that distinguishes the defect, its expected value and the independent source. Record faulty and fixed results separately. Label static predictions, wiring checks, blocked runs and observed behaviour.
- Revalidate affected evidence after relevant code, fixture, configuration, dependency or target changes.
