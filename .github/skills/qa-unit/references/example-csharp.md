# Example: a limit in C#

Checked with xUnit 4.0.4 (the v3 package) on .NET 10 and .NET 11 with Microsoft.Testing.Platform, and with xUnit 2.9.3 on VSTest.

The requirement: a quantity must be from 1 to 100.

```text
/qa-unit Test QuantityPolicy in our C# project. Only 1 to 100 is allowed.
Run the tests and show me the results.
```

`QuantityPolicy.cs` is the code under test:

```csharp
public static class QuantityPolicy
{
    public static bool IsValid(int quantity) => quantity is >= 1 and <= 100;
}
```

`QuantityPolicyTests.cs`:

```csharp
using Xunit;

public sealed class QuantityPolicyTests
{
    [Theory]
    [InlineData(0, false)]
    [InlineData(1, true)]
    [InlineData(100, true)]
    [InlineData(101, false)]
    public void DRAFT_RULE_01_AllowsOnly1To100(int quantity, bool allowed)
    {
        Assert.Equal(allowed, QuantityPolicy.IsValid(quantity));
    }
}
```

The test name starts with the case ID from the test plan. CI uses it to check that this case ran.

## Run

Use the column that matches the project. `dotnet-test-runner` explains how to find out.

| | Microsoft.Testing.Platform (`global.json` has `test.runner`) | VSTest |
|---|---|---|
| All tests | `dotnet test --project tests/Drafts.Tests` | `dotnet test tests/Drafts.Tests` |
| One class | add `--filter-class QuantityPolicyTests` | add `--filter "FullyQualifiedName~QuantityPolicyTests"` |
| One case ID | add `--filter-method "*DRAFT_RULE_01*"` | add `--filter "FullyQualifiedName~DRAFT_RULE_01"` |
| TRX report | add `--results-directory reports --report-xunit-trx --report-xunit-trx-filename dotnet.trx` | add `--results-directory reports --logger "trx;LogFileName=dotnet.trx"` |
| Fail when nothing ran | built in | add `-- RunConfiguration.TreatNoTestsAsError=true` at the end |

If the class is in a namespace, use its full name or `"*.QuantityPolicyTests"` with `--filter-class`.

Expect four passed tests, one for each row.

## Check that the test works

Changing `<= 100` to `< 100` made only the row for 100 fail:

```text
QuantityPolicyTests.DRAFT_RULE_01_AllowsOnly1To100(quantity: 100, allowed: True)
Assert.Equal() Failure: Values differ
Expected: True
Actual:   False
```

This test proves the rule. It doesn't prove that the API uses the rule. Test that with `/qa-api`.
