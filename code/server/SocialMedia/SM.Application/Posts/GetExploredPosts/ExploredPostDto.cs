using SM.Application.Shared.Models;

namespace SM.Application.Posts.GetExploredPosts;

public sealed record ExploredPostDto : ProfilePostDto
{
    public Guid AuthorId { get; init; }
    public ProfileInfo? Profile { get; init; }
}
