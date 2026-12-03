using System.Net;
using Microsoft.EntityFrameworkCore;
using SM.Application.Abstractions;
using SM.Application.Database;
using SM.Application.Shared.Extensions;
using SM.Application.Shared.Models;
using SM.Domain.Shared;

namespace SM.Application.Posts.GetExploredPosts;

internal class GetExploredPostsQueryHandler(
    IDbContextFactory<ContentDbContext> contentContextFactory,
    IDbContextFactory<IdentityDbContext> identityContextFactory,
    IDbContextFactory<MediaDbContext> mediaContextFactory)
    : IQueryHandler<GetExploredPostsQuery, ExploredPostsResponse>
{
    public async Task<Result<ExploredPostsResponse>> Handle(GetExploredPostsQuery request, CancellationToken ct)
    {
        await using var context = await contentContextFactory.CreateDbContextAsync(ct);
        var posts = await context.Posts
            .OrderByDescending(post => post.TimeStamp)
            .ThenBy(post => post.Id)
            .Select(post => new
            {
                post.Id,
                post.AuthorId,
                post.Content,
                post.TimeStamp,
                CommentsCount = post.Comments.Count(),
                ReactionCounts = post.Reactions.GroupBy(reaction => reaction.Type)
                    .Select(group => new ReactionCount(group.Key, group.Count()))
            })
            .ToPagedFeed(new PageFilter(), ct);

        if (!posts.Values.Any())
        {
            return Result.Failure<ExploredPostsResponse>(
                new Error("No posts to explore"), HttpStatusCode.NoContent);
        }

        await using var identityContext = await identityContextFactory.CreateDbContextAsync(ct);
        await using var mediaContext = await mediaContextFactory.CreateDbContextAsync(ct);
        var profiles = await identityContext.GetProfileLookupAsync(
            mediaContext, posts.Values.Select(post => post.AuthorId), ct);

        return Result.Success(new ExploredPostsResponse(new PagedFeed<ExploredPostDto>
        {
            Index = posts.Index,
            Order = posts.Order,
            Values = posts.Values.Select(post => new ExploredPostDto
            {
                PostId = post.Id,
                AuthorId = post.AuthorId,
                Profile = profiles.GetValueOrDefault(post.AuthorId),
                Content = post.Content,
                TimeStamp = post.TimeStamp,
                CommentsCount = post.CommentsCount,
                ReactionCounts = post.ReactionCounts
            })
        }));
    }
}
