namespace SM.Application.Messaging.CreateConversation;

public sealed record ConversationResponse(Guid Id, Guid[] ParticipantIds);
