using System.Net;
using Microsoft.EntityFrameworkCore;
using SM.Application.Abstractions;
using SM.Application.Database;
using SM.Application.Messaging.SendMessage;
using SM.Application.Shared.Extensions;
using SM.Application.Shared.Models;
using SM.Domain.Messaging;
using SM.Domain.Shared;

namespace SM.Application.Messaging.GetConversationMessages;

internal sealed class GetConversationMessagesQueryHandler(IDbContextFactory<MessagingDbContext> contextFactory)
    : IQueryHandler<GetConversationMessagesQuery, PagedFeed<DirectMessageResponse>>
{
    public async Task<Result<PagedFeed<DirectMessageResponse>>> Handle(
        GetConversationMessagesQuery request, CancellationToken ct)
    {
        await using var context = await contextFactory.CreateDbContextAsync(ct);
        var membership = context.Set<ConversationParticipant>().AsNoTracking()
            .Where(participant => participant.ConversationId == request.ConversationId &&
                                  participant.UserId == request.UserId);

        if (!await membership.AnyAsync(ct))
        {
            return Result.Failure<PagedFeed<DirectMessageResponse>>(
                new Error("Conversation.NotFound"), HttpStatusCode.NotFound);
        }

        var page = await context.DirectMessages.AsNoTracking()
            .Where(message => membership.Any(participant => participant.ConversationId == message.ConversationId))
            .OrderByDescending(message => message.TimeStamp)
            // SQL Server's native GUID ordering differs from Guid.CompareTo.
            .ThenBy(message => message.Id.ToString())
            .Select(message => new DirectMessageResponse(
                message.Id, message.ConversationId, message.AuthorId, message.Content, message.TimeStamp))
            .ToPagedFeed(new PageFilter { Index = request.PageNumber, Order = "TimeStamp desc, Id asc" }, ct);

        return Result.Success(page);
    }
}
