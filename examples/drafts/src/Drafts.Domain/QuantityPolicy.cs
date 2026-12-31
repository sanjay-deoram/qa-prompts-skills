namespace Drafts.Domain;

public static class QuantityPolicy
{
    public static bool IsValid(int quantity) => quantity is >= 1 and <= 100;
}
