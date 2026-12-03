using MediatR;
using Microsoft.EntityFrameworkCore;
using SM.Application.Database;
using SM.Domain.Content.Events;
using SM.Domain.Feed;

namespace SM.Application.Feed.Events;

internal sealed class PostCreatedFeedProjectionHandler(
    IDbContextFactory<SocialGraphDbContext> socialGraphContextFactory,
    FeedProjection feedProjection)
    : INotificationHandler<PostCreatedDomainEvent>
{
    public async Task Handle(PostCreatedDomainEvent notification, CancellationToken cancellationToken)
    {
        await using var socialGraphContext = await socialGraphContextFactory.CreateDbContextAsync(cancellationToken);

        var recipients = await socialGraphContext.Follows
            .AsNoTracking()
            .Where(follow => follow.FollowingId == notification.AuthorId)
            .Select(follow => follow.FollowerId)
            .ToArrayAsync(cancellationToken);

        var feedItems = recipients.Select(recipientId =>
            FeedItem.Create(recipientId, notification.PostId, notification.AuthorId, notification.CreatedAt)).ToArray();
        await feedProjection.AddAsync(feedItems, cancellationToken);
    }
}
