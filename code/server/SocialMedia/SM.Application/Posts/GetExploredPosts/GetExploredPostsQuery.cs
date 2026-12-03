using SM.Application.Abstractions;

namespace SM.Application.Posts.GetExploredPosts;

public record GetExploredPostsQuery() : IQuery<ExploredPostsResponse>;
