using SM.Application.Abstractions;

namespace SM.Application.Posts.GetExploredPosts;

public sealed record ExploredPostsResponse(PagedFeed<ExploredPostDto> ProfileFeed);
