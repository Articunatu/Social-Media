using System.Net;
using System.Net.Http.Json;
using SM.Application.Abstractions;
using SM.Application.IntegrationTests.IntegrationAbstractions;
using SM.Application.Messaging.CreateConversation;
using SM.Domain.Messaging;
using SM.Domain.Users;

namespace SM.Application.IntegrationTests.Messaging.MarkConversationRead;

public sealed class MarkConversationReadTests(IntegrationTestFixture fixture) : BaseIntegrationTest(fixture)
{
    private const string Route = "/api/messages/conversations";

    [Fact]
    public async Task Put_ShouldAdvanceOnlyTheCallersCursorAndIgnoreOlderUpdates()
    {
        var reader = User.Create(new UserDto("reader", "Test", "Reader", "reader@example.com"));
        var author = User.Create(new UserDto("author", "Test", "Author", "author@example.com"));
        await Users.AddAsync(reader, author);
        var conversation = Conversation.Create([reader.Id, author.Id]);
        var first = DirectMessage.Create(conversation.Id, "First", author.Id);
        var second = DirectMessage.Create(conversation.Id, "Second", author.Id);
        first.TimeStamp = second.TimeStamp;
        var ordered = new[] { first, second }.OrderBy(message => message.Id).ToArray();
        var newest = ordered[0];
        var older = ordered[1];
        MessagingDbContext.Conversations.Add(conversation);
        MessagingDbContext.DirectMessages.AddRange(first, second);
        await MessagingDbContext.SaveChangesAsync();

        using var readerClient = CreateApiClient(reader);
        using var authorClient = CreateApiClient(author);
        var markRoute = $"{Route}/{conversation.Id}/read-through";
        using var advance = await readerClient.PutAsync($"{markRoute}/{newest.Id}", null);
        using var stale = await readerClient.PutAsync($"{markRoute}/{older.Id}", null);
        using var repeated = await readerClient.PutAsync($"{markRoute}/{newest.Id}", null);

        advance.StatusCode.Should().Be(HttpStatusCode.NoContent);
        stale.StatusCode.Should().Be(HttpStatusCode.NoContent);
        repeated.StatusCode.Should().Be(HttpStatusCode.NoContent);
        var readerPage = await readerClient.GetFromJsonAsync<PagedFeed<ConversationResponse>>(Route);
        var authorPage = await authorClient.GetFromJsonAsync<PagedFeed<ConversationResponse>>(Route);
        readerPage!.Values.Single().LastReadMessageId.Should().Be(newest.Id);
        authorPage!.Values.Single().LastReadMessageId.Should().BeNull();
    }

    [Fact]
    public async Task Put_ShouldRejectOutsidersAndMessagesOutsideTheConversation()
    {
        var reader = User.Create(new UserDto("reader", "Test", "Reader", "reader@example.com"));
        var outsider = User.Create(new UserDto("outsider", "Test", "Outsider", "outsider@example.com"));
        await Users.AddAsync(reader, outsider);
        var conversation = Conversation.Create([reader.Id]);
        var other = Conversation.Create([reader.Id]);
        var message = DirectMessage.Create(conversation.Id, "Private", reader.Id);
        var deleted = DirectMessage.Create(conversation.Id, "Deleted", reader.Id);
        deleted.SoftDelete();
        MessagingDbContext.Conversations.AddRange(conversation, other);
        MessagingDbContext.DirectMessages.AddRange(message, deleted);
        await MessagingDbContext.SaveChangesAsync();

        using var readerClient = CreateApiClient(reader);
        using var outsiderClient = CreateApiClient(outsider);
        using var privateMessage = await outsiderClient.PutAsync($"{Route}/{conversation.Id}/read-through/{message.Id}", null);
        using var differentConversation = await readerClient.PutAsync($"{Route}/{other.Id}/read-through/{message.Id}", null);
        using var deletedMessage = await readerClient.PutAsync($"{Route}/{conversation.Id}/read-through/{deleted.Id}", null);

        privateMessage.StatusCode.Should().Be(HttpStatusCode.NotFound);
        differentConversation.StatusCode.Should().Be(HttpStatusCode.NotFound);
        deletedMessage.StatusCode.Should().Be(HttpStatusCode.NotFound);
        var page = await readerClient.GetFromJsonAsync<PagedFeed<ConversationResponse>>(Route);
        page!.Values.Should().OnlyContain(item => item.LastReadMessageId == null);
    }
}
