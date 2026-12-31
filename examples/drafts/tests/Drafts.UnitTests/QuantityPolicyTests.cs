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
