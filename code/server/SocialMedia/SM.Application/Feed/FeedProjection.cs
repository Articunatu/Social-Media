using Microsoft.EntityFrameworkCore;
using SM.Application.Abstractions;
using SM.Application.Database;
using SM.Application.Shared.Extensions;
using SM.Application.Shared.Models;
using SM.Domain.Feed;

namespace SM.Application.Feed;

internal sealed class FeedProjection(IDbContextFactory<FeedDbContext> contextFactory)
{
    public async Task<PagedFeed<FeedItem>> GetPageAsync(Guid recipientId, PageFilter filter, CancellationToken ct)
    {
        await using var context = await contextFactory.CreateDbContextAsync(ct);

        return await context.FeedItems
            .AsNoTracking()
            .Where(item => item.RecipientId == recipientId)
            .OrderByDescending(item => item.CreatedAt)
            .ThenBy(item => item.PostId)
            .ToPagedFeed(filter with { Order = "CreatedAt desc" });
    }

    public async Task AddAsync(IReadOnlyCollection<FeedItem> items, CancellationToken ct)
    {
        if (items.Count == 0)
            return;

        await using var context = await contextFactory.CreateDbContextAsync(ct);
        context.FeedItems.AddRange(items);
        await context.SaveChangesAsync(ct);
    }
}
