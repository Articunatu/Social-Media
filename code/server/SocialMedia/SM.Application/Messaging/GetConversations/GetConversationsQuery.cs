using SM.Application.Abstractions;
using SM.Application.Messaging.CreateConversation;

namespace SM.Application.Messaging.GetConversations;

public sealed record GetConversationsQuery(Guid UserId, int PageNumber) : IQuery<PagedFeed<ConversationResponse>>;
