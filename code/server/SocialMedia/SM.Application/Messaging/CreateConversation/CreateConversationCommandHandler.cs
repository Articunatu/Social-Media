using System.Net;
using Microsoft.EntityFrameworkCore;
using SM.Application.Abstractions;
using SM.Application.Database;
using SM.Domain.Messaging;
using SM.Domain.Shared;

namespace SM.Application.Messaging.CreateConversation;

internal sealed class CreateConversationCommandHandler(
    IDbContextFactory<IdentityDbContext> identityContextFactory,
    IDbContextFactory<MessagingDbContext> messagingContextFactory)
    : ICommandHandler<CreateConversationCommand, ConversationResponse>
{
    public async Task<Result<ConversationResponse>> Handle(
        CreateConversationCommand request, CancellationToken cancellationToken)
    {
        if (request.CreatorId == Guid.Empty || request.ParticipantIds is null ||
            request.ParticipantIds.Contains(Guid.Empty))
        {
            return Result.Failure<ConversationResponse>(
                new Error("Conversation.InvalidParticipants"), HttpStatusCode.BadRequest);
        }

        var participantIds = request.ParticipantIds.Prepend(request.CreatorId).Distinct().ToArray();
        if (participantIds.Length < 2)
        {
            return Result.Failure<ConversationResponse>(
                new Error("Conversation.OtherParticipantRequired"), HttpStatusCode.BadRequest);
        }

        await using var identityContext = await identityContextFactory.CreateDbContextAsync(cancellationToken);
        var existingParticipants = await identityContext.Users
            .CountAsync(user => participantIds.Contains(user.Id), cancellationToken);

        if (existingParticipants != participantIds.Length)
        {
            return Result.Failure<ConversationResponse>(
                new Error("User.NotFound"), HttpStatusCode.NotFound);
        }

        var conversation = Conversation.Create(participantIds);
        await using var messagingContext = await messagingContextFactory.CreateDbContextAsync(cancellationToken);
        messagingContext.Conversations.Add(conversation);
        await messagingContext.SaveChangesAsync(cancellationToken);

        return Result.Success(new ConversationResponse(conversation.Id, participantIds));
    }
}
