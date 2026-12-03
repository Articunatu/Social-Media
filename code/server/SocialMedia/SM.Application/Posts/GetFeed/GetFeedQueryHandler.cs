using Microsoft.EntityFrameworkCore;
using SM.Application.Abstractions;
using SM.Application.Database;
using SM.Application.Feed;
using SM.Application.Shared.Extensions;
using SM.Application.Shared.Models;
using SM.Domain.Shared;
using SM.Domain.Users.Extensions;

namespace SM.Application.Posts.GetFeed;

internal class GetFeedQueryHandler(
    FeedProjection feedProjection,
    IDbContextFactory<ContentDbContext> contentContextFactory,
    IDbContextFactory<IdentityDbContext> identityContextFactory,
    IDbContextFactory<MediaDbContext> mediaContextFactory)
    : IQueryHandler<GetFeedQuery, PagedFeed<FeedResponse>>
{
    public async Task<Result<PagedFeed<FeedResponse>>> Handle(GetFeedQuery request, CancellationToken ct)
    {
        var pagedItems = await feedProjection.GetPageAsync(request.UserId, request.Filter, ct);

        if (!pagedItems.Values.Any())
            return Result.Success(new PagedFeed<FeedResponse> { Values = [] });

        await using var contentContext = await contentContextFactory.CreateDbContextAsync(ct);
        await using var identityContext = await identityContextFactory.CreateDbContextAsync(ct);
        await using var mediaContext = await mediaContextFactory.CreateDbContextAsync(ct);

        var postIds = pagedItems.Values.Select(item => item.PostId).ToArray();
        var posts = await contentContext.Posts
            .Where(post => postIds.Contains(post.Id))
            .Select(p => new
            {
                p.Id,
                Post = new ProfilePostDto
                {
                    PostId = p.Id,
                    Content = p.Content,
                    TimeStamp = p.TimeStamp,
                    CommentsCount = p.Comments.Count(),
                    ReactionCounts = p.Reactions
                        .GroupBy(r => r.Type)
                        .Select(rt => new ReactionCount(rt.Key, rt.Count()))
                }
            })
            .ToDictionaryAsync(post => post.Id, cancellationToken: ct);

        var profiles = await identityContext.GetProfileLookupAsync(mediaContext, pagedItems.Values.Select(x => x.AuthorId), ct);

        return Result.Success(new PagedFeed<FeedResponse>
        {
            Index = pagedItems.Index,
            Order = pagedItems.Order,
            SearchText = pagedItems.SearchText,
            Values = pagedItems.Values
                .Where(item => posts.ContainsKey(item.PostId))
                .Select(item => new FeedResponse(
                    profiles.TryGetValue(item.AuthorId, out var profile)
                        ? profile
                        : new ProfileInfo(item.AuthorId, string.Empty, string.Empty, null),
                    posts[item.PostId].Post))
        });
    }
}
