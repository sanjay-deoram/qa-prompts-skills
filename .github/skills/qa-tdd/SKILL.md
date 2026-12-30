---
name: qa-tdd
description: "Drive one agreed behaviour through a failing test and verification of a developer's fix. Use for test-first changes or a defect reproduction."
argument-hint: "[layer, public interface, expected outcome, plan or write test, allowed run]"
disable-model-invocation: true
---
# qa-tdd

Choose `qa-angular`, `qa-dotnet` or `qa-browser` for the agreed layer. Read [the rules](../../qa-kit/RULES.md), applicable policies and the reviewed project profile. Plan by default. Only write requested tests. Run only approved isolated local checks. Keep application edits with the developer.

## One behaviour at a time

Use the appropriate framework guidance in [Sources](../../qa-kit/SOURCES.md). This workflow adapts Matt Pocock's `tdd` and the .NET team's `test-evidence` procedure to a test-only role.

1. **Agree on the boundary.** Name the public operation, an input or sequence, the expected observable outcome, its independent source and what this test misses. Prefer the nearest existing harness that can reveal the defect. Resolve a missing decision before encoding it. Use domain vocabulary and respect architecture decisions.
2. **Red.** Write one small, deterministic test against that boundary. Exercise real behaviour and replace only unrelated external dependencies. Keep expected values independent. Check discovery and run the case on the faulty revision when authorized. Capture the exact assertion and actual result. A setup failure, compilation failure or test that never runs is a blocker. If green unexpectedly, check selection, preconditions and whether the behaviour already exists. Never invert an expectation to manufacture red.
3. **Hand off.** Give the developer the failing case, command, revision and minimum required behaviour. Stop at red until a fix is available. State when evidence is only a prediction.
4. **Green.** On the supplied fix, repeat with the same test, setup and inputs. Check the selected name and first result, then run the relevant surrounding suite if permitted. Explain any change that makes the two runs incomparable. Preserve failures and remaining gaps.
5. **Review.** Only after green, consider test simplification without losing sensitivity. Re-run any changed tests. Get independent review before moving to the next behaviour. Record both outcomes in [evidence](../../qa-kit/templates/EVIDENCE.md).

## Example request

`/qa-tdd Write one Vitest regression test for the public quantity rule. Exactly 100 is valid under R1. Use the approved local test target. Stop at the first meaningful failure and hand it to the developer.`

See [one test-first cycle](../../qa-kit/examples/SCENARIO.md#one-test-first-cycle).
