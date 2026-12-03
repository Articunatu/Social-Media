using Microsoft.EntityFrameworkCore;
using SM.Application.IntegrationTests.IntegrationAbstractions;
using SM.Application.Posts.CreatePost;
using SM.Application.Posts.GetFeed;
using SM.Application.Shared.Models;
using SM.Application.Users.Follow;
using SM.Domain.Feed;
using SM.Domain.Users;

namespace SM.Application.IntegrationTests.Posts.GetFeed;

public class GetFeedTests(IntegrationTestFixture fixture) : BaseIntegrationTest(fixture)
{
    [Fact]
    public async Task Handle_ShouldProjectNewPostToFollowersFeed()
    {
        var follower = User.Create(new UserDto("feed_follower", "Feed", "Follower", "feed.follower@example.com"));
        var author = User.Create(new UserDto("feed_author", "Feed", "Author", "feed.author@example.com"));
        await Users.AddAsync(follower, author);

        var followResult = await Sender.Send(new FollowCommand(follower.Id, author.Id));
        var postResult = await Sender.Send(new CreatePostCommand("A projected post", author.Id));

        var feedItem = await FeedDbContext.FeedItems
            .SingleOrDefaultAsync(item => item.RecipientId == follower.Id && item.PostId == postResult.Value!.Id);
        var feedResult = await Sender.Send(new GetFeedQuery(follower.Id, new PageFilter()));

        followResult.IsSuccess.Should().BeTrue();
        postResult.IsSuccess.Should().BeTrue();
        feedItem.Should().NotBeNull();
        feedResult.IsSuccess.Should().BeTrue();
        feedResult.Value!.Values.Should().ContainSingle(item => item.Post.PostId == postResult.Value!.Id);
    }

    [Fact]
    public async Task Handle_ShouldBackfillExistingPostsWhenFollowingAuthor()
    {
        var follower = User.Create(new UserDto("backfill_follower", "Backfill", "Follower", "backfill.follower@example.com"));
        var author = User.Create(new UserDto("backfill_author", "Backfill", "Author", "backfill.author@example.com"));
        await Users.AddAsync(follower, author);

        var postResult = await Sender.Send(new CreatePostCommand("An existing post", author.Id));
        var followResult = await Sender.Send(new FollowCommand(follower.Id, author.Id));

        var feedResult = await Sender.Send(new GetFeedQuery(follower.Id, new PageFilter()));

        postResult.IsSuccess.Should().BeTrue();
        followResult.IsSuccess.Should().BeTrue();
        feedResult.IsSuccess.Should().BeTrue();
        feedResult.Value!.Values.Should().ContainSingle(item => item.Post.PostId == postResult.Value!.Id);
    }

    [Fact]
    public async Task Handle_ShouldOrderProjectedPostsByCreationTime()
    {
        var reader = User.Create(new UserDto("ordered_reader", "Ordered", "Reader", "ordered.reader@example.com"));
        var author = User.Create(new UserDto("ordered_author", "Ordered", "Author", "ordered.author@example.com"));
        await Users.AddAsync(reader, author);

        var older = await Sender.Send(new CreatePostCommand("Older post", author.Id));
        var newer = await Sender.Send(new CreatePostCommand("Newer post", author.Id));
        var olderPostId = older.Value!.Id;
        var newerPostId = newer.Value!.Id;
        var createdAt = new DateTimeOffset(2026, 8, 24, 12, 0, 0, TimeSpan.Zero);

        FeedDbContext.FeedItems.AddRange(
            FeedItem.Create(reader.Id, olderPostId, author.Id, createdAt),
            FeedItem.Create(reader.Id, newerPostId, author.Id, createdAt.AddMinutes(1)));
        await FeedDbContext.SaveChangesAsync();

        var feed = await Sender.Send(new GetFeedQuery(reader.Id, new PageFilter()));

        feed.IsSuccess.Should().BeTrue();
        feed.Value!.Values.Select(item => item.Post.PostId).Should().Equal(newerPostId, olderPostId);
    }
}
