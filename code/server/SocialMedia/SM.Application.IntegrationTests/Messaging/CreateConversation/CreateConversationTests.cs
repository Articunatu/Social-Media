using System.Net;
using System.Net.Http.Json;
using Microsoft.EntityFrameworkCore;
using SM.Application.IntegrationTests.IntegrationAbstractions;
using SM.Application.Messaging.CreateConversation;
using SM.Application.Messaging.SendMessage;
using SM.Domain.Users;

namespace SM.Application.IntegrationTests.Messaging.CreateConversation;

public sealed class CreateConversationTests(IntegrationTestFixture fixture) : BaseIntegrationTest(fixture)
{
    private const string CreateRoute = "/api/messages/conversations";

    [Fact]
    public async Task Post_ShouldPersistDistinctParticipantsAndAllowSending()
    {
        var creator = User.Create(new UserDto("creator", "Test", "Creator", "creator@example.com"));
        var recipient = User.Create(new UserDto("recipient", "Test", "Recipient", "recipient@example.com"));
        await Users.AddAsync(creator, recipient);
        using var client = CreateApiClient(creator);

        using var response = await client.PostAsJsonAsync(CreateRoute, new
        {
            CreatorId = recipient.Id,
            ParticipantIds = new[] { recipient.Id, recipient.Id }
        });

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        var created = await response.Content.ReadFromJsonAsync<ConversationResponse>();
        created!.ParticipantIds.Should().BeEquivalentTo(new[] { creator.Id, recipient.Id });

        var persisted = await MessagingDbContext.Conversations.Include(conversation => conversation.Participants)
            .SingleAsync(conversation => conversation.Id == created.Id);
        persisted.Participants.Select(participant => participant.UserId)
            .Should().BeEquivalentTo(created.ParticipantIds);

        using var sendResponse = await client.PostAsJsonAsync("/api/messages/send",
            new SendMessageCommand(created.Id, Guid.Empty, "Hello"));
        sendResponse.StatusCode.Should().Be(HttpStatusCode.OK);
    }

    [Fact]
    public async Task Post_ShouldRejectUnknownParticipantsWithoutCreatingConversation()
    {
        var creator = User.Create(new UserDto("creator", "Test", "Creator", "creator@example.com"));
        await Users.AddAsync(creator);
        using var client = CreateApiClient(creator);

        using var response = await client.PostAsJsonAsync(CreateRoute, new { ParticipantIds = new[] { Guid.NewGuid() } });

        response.StatusCode.Should().Be(HttpStatusCode.NotFound);
        (await MessagingDbContext.Conversations.AnyAsync()).Should().BeFalse();
    }

    [Fact]
    public async Task Post_ShouldRequireAnotherParticipant()
    {
        var creator = User.Create(new UserDto("creator", "Test", "Creator", "creator@example.com"));
        await Users.AddAsync(creator);
        using var client = CreateApiClient(creator);

        using var response = await client.PostAsJsonAsync(CreateRoute, new { ParticipantIds = new[] { creator.Id } });

        response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
        (await MessagingDbContext.Conversations.AnyAsync()).Should().BeFalse();
    }

    [Fact]
    public async Task Post_ShouldRequireAuthentication()
    {
        using var client = CreateApiClient();

        using var response = await client.PostAsJsonAsync(CreateRoute, new { ParticipantIds = new[] { Guid.NewGuid() } });

        response.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }
}
