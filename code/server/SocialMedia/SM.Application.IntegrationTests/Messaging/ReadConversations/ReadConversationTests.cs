using System.Net;
using System.Net.Http.Json;
using SM.Application.Abstractions;
using SM.Application.IntegrationTests.IntegrationAbstractions;
using SM.Application.Messaging.CreateConversation;
using SM.Application.Messaging.SendMessage;
using SM.Domain.Messaging;
using SM.Domain.Shared;
using SM.Domain.Users;

namespace SM.Application.IntegrationTests.Messaging.ReadConversations;

public sealed class ReadConversationTests(IntegrationTestFixture fixture) : BaseIntegrationTest(fixture)
{
    private const string ConversationsRoute = "/api/messages/conversations";

    [Fact]
    public async Task GetConversations_ShouldOnlyReturnMembershipsFromAccessToken()
    {
        var reader = User.Create(new UserDto("reader", "Test", "Reader", "reader@example.com"));
        var other = User.Create(new UserDto("other", "Test", "Other", "other@example.com"));
        await Users.AddAsync(reader, other);

        var visible = Conversation.Create([reader.Id, other.Id]);
        var hidden = Conversation.Create([other.Id]);
        MessagingDbContext.Conversations.AddRange(visible, hidden);
        await MessagingDbContext.SaveChangesAsync();

        using var client = CreateApiClient(reader);
        var page = await client.GetFromJsonAsync<PagedFeed<ConversationResponse>>(
            $"{ConversationsRoute}?userId={other.Id}");

        var conversation = page!.Values.Should().ContainSingle().Which;
        conversation.Id.Should().Be(visible.Id);
        conversation.ParticipantIds.Should().BeEquivalentTo(new[] { reader.Id, other.Id });
    }

    [Fact]
    public async Task GetMessages_ShouldPageNewestFirstAndExcludeDeletedMessages()
    {
        var reader = User.Create(new UserDto("reader", "Test", "Reader", "reader@example.com"));
        await Users.AddAsync(reader);
        var conversation = Conversation.Create([reader.Id]);
        MessagingDbContext.Conversations.Add(conversation);
        var oldest = DateTimeOffset.UnixEpoch;
        var messages = Enumerable.Range(0, Constants.PAGE_SIZE + 1).Select(offset =>
        {
            var message = DirectMessage.Create(conversation.Id, $"Message {offset}", reader.Id);
            message.TimeStamp = oldest.AddMinutes(offset);
            return message;
        }).ToArray();
        var deleted = DirectMessage.Create(conversation.Id, "Deleted", reader.Id);
        deleted.SoftDelete();
        MessagingDbContext.DirectMessages.AddRange(messages);
        MessagingDbContext.DirectMessages.Add(deleted);
        await MessagingDbContext.SaveChangesAsync();

        using var client = CreateApiClient(reader);
        var route = $"{ConversationsRoute}/{conversation.Id}/messages";
        var first = await client.GetFromJsonAsync<PagedFeed<DirectMessageResponse>>(route);
        var second = await client.GetFromJsonAsync<PagedFeed<DirectMessageResponse>>($"{route}?pageNumber=1");
        var overflow = await client.GetFromJsonAsync<PagedFeed<DirectMessageResponse>>(
            $"{route}?pageNumber={int.MaxValue}");

        first!.Values.Select(message => message.Id).Should().Equal(messages.Reverse().Take(Constants.PAGE_SIZE)
            .Select(message => message.Id));
        second!.Values.Select(message => message.Id).Should().Equal(messages[0].Id);
        overflow!.Values.Should().BeEmpty();
    }

    [Fact]
    public async Task GetMessages_ShouldReturnNotFoundForNonMembersAndMissingConversations()
    {
        var member = User.Create(new UserDto("member", "Test", "Member", "member@example.com"));
        var outsider = User.Create(new UserDto("outsider", "Test", "Outsider", "outsider@example.com"));
        await Users.AddAsync(member, outsider);
        var conversation = Conversation.Create([member.Id]);
        MessagingDbContext.Conversations.Add(conversation);
        await MessagingDbContext.SaveChangesAsync();

        using var client = CreateApiClient(outsider);
        using var hidden = await client.GetAsync($"{ConversationsRoute}/{conversation.Id}/messages?userId={member.Id}");
        using var missing = await client.GetAsync($"{ConversationsRoute}/{Guid.NewGuid()}/messages");

        hidden.StatusCode.Should().Be(HttpStatusCode.NotFound);
        missing.StatusCode.Should().Be(HttpStatusCode.NotFound);
    }
}
