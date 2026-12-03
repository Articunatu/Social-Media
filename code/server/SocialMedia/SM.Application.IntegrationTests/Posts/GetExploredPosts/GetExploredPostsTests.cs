using System.Net.Http.Json;
using SM.Application.IntegrationTests.IntegrationAbstractions;
using SM.Application.Posts.GetExploredPosts;
using SM.Domain.Content;
using SM.Domain.Photos;
using SM.Domain.Users;

namespace SM.Application.IntegrationTests.Posts.GetExploredPosts;

public class GetExploredPostsTests(IntegrationTestFixture fixture) : BaseIntegrationTest(fixture)
{
    [Fact]
    public async Task GetExploredPosts_ReturnsMatchingProfilesAndKeepsPostsWithMissingProfiles()
    {
        var author = User.Create(new UserDto("explore_author", "Explore", "Author", "author@example.com"));
        var other = User.Create(new UserDto("other_author", "Other", "Author", "other@example.com"));
        await Users.AddAsync(author, other);

        var missingAuthorId = Guid.NewGuid();
        var authoredPost = new Post(Guid.NewGuid()) { AuthorId = author.Id, Content = "First author" };
        var otherPost = new Post(Guid.NewGuid()) { AuthorId = other.Id, Content = "Second author" };
        var missingProfilePost = new Post(Guid.NewGuid()) { AuthorId = missingAuthorId, Content = "Missing profile" };
        ContentDbContext.Posts.AddRange(authoredPost, otherPost, missingProfilePost);
        await ContentDbContext.SaveChangesAsync();

        await using var media = await MediaDbContextFactory.CreateDbContextAsync();
        var photo = new Photo(Guid.NewGuid())
        {
            UserId = author.Id,
            Type = PhotoType.Profile,
            ContentType = "image/png",
            Data = [1, 2, 3]
        };
        media.Photos.Add(photo);
        await media.SaveChangesAsync();

        using var client = CreateApiClient();
        var response = await client.GetFromJsonAsync<ExploredPostsResponse>("/api/posts/get-explored-posts");
        var posts = response!.ProfileFeed.Values.ToDictionary(post => post.PostId);

        posts.Should().HaveCount(3);
        posts[authoredPost.Id].Content.Should().Be(authoredPost.Content);
        posts[authoredPost.Id].AuthorId.Should().Be(author.Id);
        posts[authoredPost.Id].Profile!.Id.Should().Be(author.Id);
        posts[authoredPost.Id].Profile!.Tag.Should().Be(author.Tag);
        posts[authoredPost.Id].Profile!.FullName.Should().Be("Explore Author");
        posts[authoredPost.Id].Profile!.ProfilePhoto!.Id.Should().Be(photo.Id);
        posts[otherPost.Id].AuthorId.Should().Be(other.Id);
        posts[otherPost.Id].Profile!.Id.Should().Be(other.Id);
        posts[otherPost.Id].Profile!.ProfilePhoto.Should().BeNull();
        posts[missingProfilePost.Id].AuthorId.Should().Be(missingAuthorId);
        posts[missingProfilePost.Id].Profile.Should().BeNull();
    }
}
