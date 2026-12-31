# Example: a client, an API and a mock that disagree

```text
/qa-mock Compare how the draft editor saves with what the API returns
and what our mocks return. Don't change anything.
```

## What was compared

**Agreed** in the ticket: a save sends the quantity and the version the user started from. The API answers

- 200 with the new version,
- 409 with `version_conflict` if someone else saved first,
- 400 with `invalid_quantity` if the quantity isn't allowed.

**Server,** `DraftEndpoints.cs`:

```csharp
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
```

**Client,** `draft-editor.ts`:

```ts
const body = { quantity: field.valueAsNumber, version: this.draft().version };
this.http.put(`/api/drafts/${id}`, body).subscribe({
  next: () => this.state.set('saved'),
  error: error => this.state.set(error.status === 409 ? 'conflict' : 'failed'),
});
```

**Mock,** `mocks/drafts.ts`, with Mock Service Worker:

```ts
http.put('/api/drafts/:id', async ({ request }) => {
  const { version } = await request.json();
  return version === 7
    ? HttpResponse.json({ id: 'd1', quantity: 11, version: 7 })
    : HttpResponse.json({ error: 'version_conflict' });
});
```

## Differences

| | Agreed | Server | Client | Mock | Risk | Tests to add |
|---|---|---|---|---|---|---|
| Refused save | 409, `code` | 409, `code` | Looks only at the status | **200**, `error` | With the mock a refused save looks successful, so nobody sees the conflict message until production. | `/qa-mock`: answer 409 and check the message. Correct the mock. |
| Version after a save | New | New | **Ignored** | **Old** | The user's second save in a row is refused, although nobody else changed the draft. | `/qa-mock`: save twice and expect the new version in the second request. |
| Empty quantity | 400, `invalid_quantity` | 400, **no body** | Sends `null`, shows "Not saved. Try again." | Missing | Users aren't told what is wrong and try again for nothing. | `/qa-api`: send `null` and expect `invalid_quantity`. `/qa-mock`: check the message. |
| Quantity as text, `"12"` | Number | Accepted | Sends a number | Not checked | None today | None |

- `valueAsNumber` is `NaN` for an empty field, and JSON turns `NaN` into `null`. An `int` can't be `null`, so ASP.NET Core refuses the request before the code that answers `invalid_quantity` runs.
- `HttpResponse.json(...)` answers 200 unless you pass a status.

**To decide:** should an empty quantity return `invalid_quantity` (API team), and what should the user read (product owner)?

**Not seen:** other clients that use this API.

## Was the comparison right?

Yes. The API in `examples/drafts` in this kit's repository gave these answers. It answers `null` with a body only in the `Development` environment. In the [Angular example](example.md), `DRAFT_UI_02` fails if the client ignores the new version:

```text
expected { quantity: 12, version: 7 } to deeply equal { quantity: 12, version: 8 }
```
