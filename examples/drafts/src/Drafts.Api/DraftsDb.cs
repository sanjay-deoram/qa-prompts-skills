using Drafts.Domain;
using Microsoft.EntityFrameworkCore;

namespace Drafts.Api;

public sealed class DraftsDb(DbContextOptions<DraftsDb> options) : DbContext(options)
{
    public DbSet<Draft> Drafts => Set<Draft>();
}
