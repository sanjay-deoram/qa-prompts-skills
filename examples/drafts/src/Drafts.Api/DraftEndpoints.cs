using System.Security.Claims;
using Drafts.Domain;
using Microsoft.EntityFrameworkCore;

namespace Drafts.Api;

public sealed record CreateDraft(int Quantity);
public sealed record SaveDraft(int Quantity, int Version);
public sealed record DraftView(Guid Id, int Quantity, int Version);

public static class DraftEndpoints
{
    public static void MapDrafts(this IEndpointRouteBuilder app)
    {
        var drafts = app.MapGroup("/api/drafts").RequireAuthorization();

        drafts.MapGet("/{id:guid}", async (Guid id, DraftsDb db, CancellationToken stop) =>
            await db.Drafts.FindAsync([id], stop) is { } draft ? Results.Ok(View(draft)) : Results.NotFound());

        drafts.MapPost("/", async (
            CreateDraft create, ClaimsPrincipal user, DraftsDb db, TimeProvider clock, CancellationToken stop) =>
        {
            if (!QuantityPolicy.IsValid(create.Quantity)) return InvalidQuantity();

            var draft = new Draft
            {
                OwnerEmail = user.FindFirstValue(ClaimTypes.Email)!, Quantity = create.Quantity, SavedAt = clock.GetUtcNow(),
            };
            db.Add(draft);
            await db.SaveChangesAsync(stop);
            return Results.Created($"/api/drafts/{draft.Id}", View(draft));
        }).RequireAuthorization("edit drafts");

        drafts.MapPut("/{id:guid}", async (Guid id, SaveDraft save, DraftsDb db, TimeProvider clock, CancellationToken stop) =>
        {
            if (!QuantityPolicy.IsValid(save.Quantity)) return InvalidQuantity();

            // One statement checks the version and stores the change, so two saves can't both succeed.
            var changed = await db.Drafts
                .Where(draft => draft.Id == id && draft.Version == save.Version)
                .ExecuteUpdateAsync(update => update
                    .SetProperty(draft => draft.Quantity, save.Quantity)
                    .SetProperty(draft => draft.Version, draft => draft.Version + 1)
                    .SetProperty(draft => draft.SavedAt, clock.GetUtcNow()), stop);

            var stored = await db.Drafts.AsNoTracking().SingleOrDefaultAsync(draft => draft.Id == id, stop);
            if (stored is null) return Results.NotFound();
            return changed == 1 ? Results.Ok(View(stored)) : Results.Conflict(new { code = "version_conflict" });
        }).RequireAuthorization("edit drafts");

        drafts.MapDelete("/{id:guid}", async (Guid id, DraftsDb db, CancellationToken stop) =>
        {
            await db.Drafts.Where(draft => draft.Id == id).ExecuteDeleteAsync(stop);
            return Results.NoContent();
        }).RequireAuthorization("edit drafts");
    }

    private static DraftView View(Draft draft) => new(draft.Id, draft.Quantity, draft.Version);

    private static IResult InvalidQuantity() => Results.BadRequest(new { code = "invalid_quantity" });
}
