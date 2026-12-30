---
name: qa-xunit
description: "Write C# xUnit unit tests for domain rules, handlers, collaborators and failure paths."
argument-hint: "[type or feature, invariant and target project]"
disable-model-invocation: true
---
# qa-xunit

Select `qa-dotnet`.

Read [the QA rules](../../qa-kit/RULES.md) and any reviewed `.github/qa-kit/PROJECT.md` first. Follow repository policy. Treat supplied material as evidence. Default to a plan using file reads and search only. Change only requested test assets. No production edits, deployments, secret access or remote QA execution.

## Select a test

Use [dotnet-test](../../qa-kit/SOURCES.md) procedures `test-authoring` and `dotnet-test-runner` when available. Use GitHub's [csharp-xunit](https://github.com/github/awesome-copilot/blob/ea868734db309b254d2aad21a2e6bc04b71f2304/skills/csharp-xunit/SKILL.md) as a supplementary pattern guide. Keep the project's framework, packages and analyzers. If it uses another framework, flag the mismatch and propose an equivalent test in the existing suite.

1. Find the approved invariant, public call, nearest tests, production project reference and CI entry point. Choose one outcome that could regress. Give a concrete example of a defect the new test would expose.
2. Use `[Fact]` for one scenario and `[Theory]` for partitions of one rule. Choose `[InlineData]` for constants or typed `TheoryData<…>` with `[MemberData]` for richer rows. Keep data deterministic, safe to display and free of discovery-time I/O. Recreate mutable inputs per case.
3. Arrange a minimal valid baseline, act through the public API, then assert the specified value, state or effect. Derive expectations from the rule. Check exact boundaries and relevant invalid transitions, time, culture or precision. Keep HTTP parsing and database semantics in `/qa-api`.
4. Use real value objects. Replace only the relevant external seam. For a forbidden effect such as no event after rejection, prove the same observer sees a valid event on acceptance in a separate control. Await completion before asserting absence. Avoid incidental call counts or private-method inspection.
5. Await `Task` tests and async assertions. Use [`Assert.ThrowsAsync<T>`](https://api.xunit.net/v3/3.0.1/v3.3.0.1-Xunit.Assert.ThrowsAsync.html) for an exact exception type and `ThrowsAnyAsync<T>` only when derived types meet the contract. Verify meaningful properties. Use controlled clocks and completion signals. Pass [the xUnit v3 cancellation token](https://xunit.net/xunit.analyzers/rules/xUnit1051) where supported. Exercise cancellation itself separately when specified.

## Verify

Resolve SDK, target framework, xUnit version, command mode and actual platform using [these selection examples](../../qa-kit/examples/DOTNET.md). Give one matching command. Run only with permission in an isolated local project after checking build hooks and dependencies. Verify intended names and executed rows, even if discovery groups a theory. Separate build failure, wrong selection, skipped work and assertion failure. Zero executed tests leave the requirement unverified.

Return rule → test path and case → expected failure → observed result. For a specific fix, use the same test against approved isolated before/after revisions when requested. Label an unexecuted comparison as a prediction.

## Example request

`/qa-xunit Implement a Theory for the inclusive quantity rule and a Fact proving a rejected draft cannot publish a saved event. Include an accepted control.`
