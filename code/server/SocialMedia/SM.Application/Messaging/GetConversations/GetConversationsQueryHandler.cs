using Microsoft.EntityFrameworkCore;
using SM.Application.Abstractions;
using SM.Application.Database;
using SM.Application.Messaging.CreateConversation;
using SM.Application.Shared.Extensions;
using SM.Application.Shared.Models;
using SM.Domain.Shared;

namespace SM.Application.Messaging.GetConversations;

internal sealed class GetConversationsQueryHandler(IDbContextFactory<MessagingDbContext> contextFactory)
    : IQueryHandler<GetConversationsQuery, PagedFeed<ConversationResponse>>
{
    public async Task<Result<PagedFeed<ConversationResponse>>> Handle(GetConversationsQuery request, CancellationToken ct)
    {
        await using var context = await contextFactory.CreateDbContextAsync(ct);
        var page = await context.Conversations.AsNoTracking()
            .Where(conversation => conversation.Participants.Any(participant => participant.UserId == request.UserId))
            .OrderByDescending(conversation => conversation.Id)
            .Select(conversation => new ConversationResponse(conversation.Id,
                conversation.Participants.Select(participant => participant.UserId).ToArray())
            {
                LastReadMessageId = conversation.Participants
                    .Where(participant => participant.UserId == request.UserId)
                    .Select(participant => participant.LastReadMessageId)
                    .FirstOrDefault()
            })
            .ToPagedFeed(new PageFilter { Index = request.PageNumber, Order = "Id desc" }, ct);

        return Result.Success(page);
    }
}
