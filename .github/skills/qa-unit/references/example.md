# Example: a limit, and old code without a requirement

Checked with xUnit 4.0.4 (the v3 packages) on .NET 10.

## A limit

The requirement: a quantity must be from 1 to 100. The files are in `examples/drafts` in this kit's repository.

```text
/qa-unit Test QuantityPolicy. Only 1 to 100 is allowed. Run the tests and show me the results.
```

`src/Drafts.Domain/QuantityPolicy.cs` is the code under test:

```csharp
namespace Drafts.Domain;

public static class QuantityPolicy
{
    public static bool IsValid(int quantity) => quantity is >= 1 and <= 100;
}
```

`tests/Drafts.UnitTests/QuantityPolicyTests.cs`:

```csharp
using Drafts.Domain;

namespace Drafts.UnitTests;

public sealed class QuantityPolicyTests
{
    [Theory]
    [InlineData(0, false)]
    [InlineData(1, true)]
    [InlineData(100, true)]
    [InlineData(101, false)]
    public void DRAFT_RULE_01_AllowsOnly1To100(int quantity, bool allowed) =>
        Assert.Equal(allowed, QuantityPolicy.IsValid(quantity));
}
```

The name starts with the case ID from the test plan. CI uses it to check that this case ran.

`dotnet test --project tests/Drafts.UnitTests --filter-class "*.QuantityPolicyTests"` passed 4 tests. With `< 100` instead of `<= 100`, only the row for 100 failed:

```text
Drafts.UnitTests.QuantityPolicyTests.DRAFT_RULE_01_AllowsOnly1To100(quantity: 100, allowed: True)
Assert.Equal() Failure: Values differ
Expected: True
Actual:   False
```

This test proves the rule. It doesn't prove that the API uses the rule. That needs `/qa-api`.

## Old code without a requirement

```text
/qa-unit We have to add a new country to ShippingCosts.For. It has no tests, and nobody knows the rules.
Record what it does today before we change it.
```

The code under test:

```csharp
namespace Shop.Domain;

public static class ShippingCosts
{
    public static decimal For(decimal total, int items, string country)
    {
        if (items == 0) return 0m;
        var costs = 4.90m;
        if (country != "DE") costs += 5m;
        if (items > 10) costs += (items - 10) * 0.25m;
        if (total > 100m && country == "DE") costs = 0m;
        return costs;
    }
}
```

The record has one row for each side of each condition:

```csharp
using Shop.Domain;

namespace Shop.UnitTests;

/// <summary>Records what the code does today, so that a change can't alter it by accident. Nobody has confirmed these results.</summary>
[Trait("Record", "today")]
public sealed class ShippingCostsTests
{
    [Theory]
    [InlineData(50, 0, "DE", 0)]
    [InlineData(50, 1, "DE", 4.90)]
    [InlineData(50, 10, "DE", 4.90)]
    [InlineData(50, 11, "DE", 5.15)]
    [InlineData(100, 1, "DE", 4.90)]
    [InlineData(100.01, 1, "DE", 0)]
    [InlineData(100.01, 1, "AT", 9.90)]
    [InlineData(50, 1, "de", 9.90)]
    public void SHIPPING_TODAY_01(decimal total, int items, string country, decimal costs) =>
        Assert.Equal(costs, ShippingCosts.For(total, items, country));
}
```

8 tests passed. `/qa-mutation` put 16 faults into the method. The record caught 15. The last one, `items >= 10`, changes nothing, because the first ten pieces cost nothing extra either way.

**Questions that the record raised:**

| Today | Question | Who can answer |
|---|---|---|
| `"de"` costs 9.90, `"DE"` costs 4.90 | Can a small-letter code reach this method? Then customers in Germany pay too much. | Developer |
| Exactly 100.00 still pays for shipping | Does the shop promise "free from 100" or "free over 100"? | Product owner |

The developer can now add the new country. A test that turns red shows that something else has changed too.
