# C# and xUnit

Use `qa-dotnet` with the [draft requirements](SCENARIO.md). Replace the fictional types, namespace, paths and fixture with your project's equivalents. The kit supplies instructions and test excerpts. No application, database or test packages are installed.

## 1. Check the domain rule

`/qa-xunit Implement boundary tests for the inclusive quantity rule in the existing domain test project. Identify a defect each row detects and show the one matching test command. Do not run it yet.`

An integer quantity from 1 through 100 is valid. The first and last rows catch acceptance just outside the range. The two inner rows catch accidental exclusive comparisons. Fractional JSON belongs in a separate binding test.

```csharp
using Xunit;

namespace Drafts.Tests
{
    public sealed class QuantityPolicyTests
    {
        [Theory]
        [InlineData(0, false)]
        [InlineData(1, true)]
        [InlineData(100, true)]
        [InlineData(101, false)]
        public void Allowed_AtBoundary_ReturnsExpected(int quantity, bool expected)
        {
            bool allowed = QuantityPolicy.Allowed(quantity);

            Assert.Equal(expected, allowed);
        }
    }
}
```

## 2. Select one matching command

Use [`dotnet-test-runner`](https://github.com/dotnet/skills/tree/33c0c744b09ba5c8c0f73b0ec12cbedbc8806412/plugins/dotnet-test/skills/dotnet-test-runner) and the approved repository entry point. The [CLI mode](https://learn.microsoft.com/en-us/dotnet/core/testing/unit-testing-with-dotnet-test) determines argument placement. The platform and framework determine filter syntax.

- Read the working directory's applicable SDK selection, `global.json`, project, `Directory.Build.props`, `Directory.Build.targets`, central package versions, explicit imports and CI overrides. Resolve conditions in import order separately for each target framework. For classic non-SDK projects preserve the existing MSBuild and test runner workflow.
- Check framework and adapter versions, `UseVSTest`, `UseMicrosoftTestingPlatformRunner`, `TestingPlatformDotnetTestSupport` and `OutputType`. A package reference or target framework alone cannot select the runner. For SDK 11+ check any [`DOTNET_TEST_RUNNER` override](https://learn.microsoft.com/en-us/dotnet/core/tools/dotnet-test) in the approved invocation. If settings conflict, report the conflict before running.
- The examples assume one restored SDK-style project, an isolated build and no implicit restore. Choose **one** case. To list candidates first, replace the filter and its value with `--list-tests` in the same position. Discovery can execute project code.

**VSTest with the xUnit adapter**

```sh
dotnet test tests/Domain.Tests/Domain.Tests.csproj --no-restore --filter "FullyQualifiedName~Drafts.Tests.QuantityPolicyTests."
```

**Native Microsoft.Testing.Platform (MTP) with xUnit v3**

Requires SDK 10+, MTP 1.7+ and a compatible executable test project. The usual selection is `test.runner` set to `Microsoft.Testing.Platform` in `global.json`.

```sh
dotnet test --project tests/Domain.Tests/Domain.Tests.csproj --no-restore --filter-class Drafts.Tests.QuantityPolicyTests
```

**VSTest command mode forwarding to an xUnit v3 MTP executable**

Use only with an established, compatible bridge and `TestingPlatformDotnetTestSupport=true`. Pass application options after `--`. SDK 10+ with MTP 2.x does not support this bridge. If discovery hides the names, add `-p:TestingPlatformCaptureOutput=false` before `--` for that isolated discovery run. Keep raw output private.

```sh
dotnet test tests/Domain.Tests/Domain.Tests.csproj --no-restore -- --filter-class Drafts.Tests.QuantityPolicyTests
```

Expect four executed inputs for the example. A zero exit code alone cannot confirm selection. Record the names, inputs and outcomes. For a known fix, compare the same tests on authorized isolated before/after revisions. For example, a revision rejecting quantity 100 should fail only the 100 row. State whether this was observed or predicted.

For CI use a fresh report per project and target. VSTest supports `--logger trx`. MTP's `--report-trx` requires the [TRX report extension](https://learn.microsoft.com/en-us/dotnet/core/testing/microsoft-testing-platform-test-reports). Verify available options and the actual report format. See [CI checks](../ci/README.md).

## 3. Check the write and the rejected overwrite

`/qa-api Design a contained two-editor stale save test. Identify the actual persistence and outbound effects before creating the host. Verify the first commit independently, then prove the rejection preserves it.`

This xUnit v3 excerpt requires a project-specific `IsolatedDraftApi` fixture. For v2 use the suite's own bounded cancellation token and fixture lifetime. Before starting the app, the fixture must establish these conditions.

- It owns a disposable instance of the application's database engine and a [WebApplicationFactory](https://learn.microsoft.com/en-us/aspnet/core/test/integration-tests) for the real entry assembly. Enforce isolation before startup, use the application's migrations on that instance, keep real authorization policies and isolate unrelated external effects.
- `CreateEditor` returns a separate authenticated client with redirects disabled. The two synthetic editors have write access to the same draft. Verify their identities and use a separate current-version control to prove editor B can save. Test authentication leaves live sign-in unverified.
- `NewDraftAsync` creates a unique, owned record with no accepted saves. It returns an async-disposable handle with a relative `Path`. `ReadFreshAsync` uses a new scope to return an immutable snapshot of committed state and accepted-save event count for that ID. Use a bounded independent cleanup deadline even when the test token is cancelled.

```csharp
using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Threading.Tasks;
using Xunit;

public sealed class DraftApiTests : IClassFixture<IsolatedDraftApi>
{
    private readonly IsolatedDraftApi api;
    public DraftApiTests(IsolatedDraftApi api) => this.api = api;

    [Fact]
    public async Task DRAFT_API_02()
    {
        var token = TestContext.Current.CancellationToken;
        await using var draft = await api.NewDraftAsync(10, 7, token);
        using var a = api.CreateEditor("editor-a");
        using var b = api.CreateEditor("editor-b");
        var first = await a.GetFromJsonAsync<JsonElement>(draft.Path, token);
        var second = await b.GetFromJsonAsync<JsonElement>(draft.Path, token);
        Assert.Equal(10, first.GetProperty("quantity").GetInt32());
        Assert.Equal(10, second.GetProperty("quantity").GetInt32());
        Assert.Equal(7, first.GetProperty("version").GetInt32());
        Assert.Equal(7, second.GetProperty("version").GetInt32());

        using var accepted = await a.PutAsJsonAsync(draft.Path,
            new { quantity = 11, version = 7 }, token);
        Assert.Equal(HttpStatusCode.OK, accepted.StatusCode);
        var saved = await accepted.Content.ReadFromJsonAsync<JsonElement>(token);
        Assert.Equal(11, saved.GetProperty("quantity").GetInt32());
        Assert.Equal(8, saved.GetProperty("version").GetInt32());
        var before = await draft.ReadFreshAsync(token);
        Assert.Equal(11, before.Quantity);
        Assert.Equal(8, before.Version);
        Assert.Equal(1, before.AcceptedSaveCount);

        using var stale = await b.PutAsJsonAsync(draft.Path,
            new { quantity = 12, version = 7 }, token);
        Assert.Equal(HttpStatusCode.Conflict, stale.StatusCode);
        var error = await stale.Content.ReadFromJsonAsync<JsonElement>(token);
        Assert.Equal("version_conflict", error.GetProperty("code").GetString());

        var after = await draft.ReadFreshAsync(token);
        Assert.Equal(before.Quantity, after.Quantity);
        Assert.Equal(before.Version, after.Version);
        Assert.Equal(before.AcceptedSaveCount, after.AcceptedSaveCount);
    }
}
```

A server that writes 12 and still returns 409 must fail the final read. If events can be replaced, also compare the committed event ID and payload. If dispatch is asynchronous, inspect the committed outbox or wait for a controlled drain with a deadline. An immediately empty queue proves little. An ordered stale update leaves simultaneous transaction handling unverified.

## 4. Check authorization independently

`/qa-api Implement DRAFT_API_03. A read-only identity may GET an existing draft. A valid current-version PUT must return 403. Assert quantity, version and accepted-event count unchanged in a fresh scope. Include an authorized positive control in a separate case. No production edits.`

Report the real provider, fixture substitutes, executed IDs, cleanup and remaining gaps using the [evidence form](../templates/EVIDENCE.md).
