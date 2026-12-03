using SM.Application.Abstractions;
using SM.Application.Messaging.SendMessage;

namespace SM.Application.Messaging.GetConversationMessages;

public sealed record GetConversationMessagesQuery(Guid ConversationId, Guid UserId, int PageNumber)
    : IQuery<PagedFeed<DirectMessageResponse>>;
