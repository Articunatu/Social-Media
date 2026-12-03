using MediatR;
using SM.Application.Abstractions;

namespace SM.Application.Messaging.MarkConversationRead;

public sealed record MarkConversationReadCommand(Guid ConversationId, Guid UserId, Guid MessageId) : ICommand<Unit>;
