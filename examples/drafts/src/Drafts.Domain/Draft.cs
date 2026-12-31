namespace Drafts.Domain;

public sealed class Draft
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public required string OwnerEmail { get; init; }
    public int Quantity { get; set; }
    public int Version { get; set; } = 1;
    public DateTimeOffset SavedAt { get; set; }
    public DateTimeOffset? RemindedAt { get; set; }
}
