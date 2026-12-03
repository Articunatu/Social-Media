using SM.Application.Abstractions;

namespace SM.Application.Messaging.CreateConversation;

public sealed record CreateConversationCommand(Guid CreatorId, Guid[]? ParticipantIds) : ICommand<ConversationResponse>;
