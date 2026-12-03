using System.Net;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SM.Application.Abstractions;
using SM.Application.Database;
using SM.Domain.Messaging;
using SM.Domain.Shared;

namespace SM.Application.Messaging.MarkConversationRead;

internal sealed class MarkConversationReadCommandHandler(IDbContextFactory<MessagingDbContext> contextFactory)
    : ICommandHandler<MarkConversationReadCommand, Unit>
{
    public async Task<Result<Unit>> Handle(MarkConversationReadCommand request, CancellationToken ct)
    {
        await using var context = await contextFactory.CreateDbContextAsync(ct);
        while (true)
        {
            var participant = await context.Set<ConversationParticipant>().SingleOrDefaultAsync(
                participant => participant.ConversationId == request.ConversationId &&
                               participant.UserId == request.UserId, ct);
            if (participant is null)
                return Result.Failure<Unit>(new Error("Conversation.NotFound"), HttpStatusCode.NotFound);

            var message = await context.DirectMessages.AsNoTracking().SingleOrDefaultAsync(
                message => message.Id == request.MessageId && message.ConversationId == request.ConversationId, ct);
            if (message is null)
                return Result.Failure<Unit>(new Error("Message.NotFound"), HttpStatusCode.NotFound);

            if (!participant.MarkReadThrough(message))
                return Result.Success(Unit.Value);

            try
            {
                await context.SaveChangesAsync(ct);
                return Result.Success(Unit.Value);
            }
            catch (DbUpdateConcurrencyException)
            {
                // Recheck the latest cursor and membership before retrying.
                context.Entry(participant).State = EntityState.Detached;
            }
        }
    }
}
