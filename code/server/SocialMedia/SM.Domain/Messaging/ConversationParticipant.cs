namespace SM.Domain.Messaging;

public sealed class ConversationParticipant(Guid conversationId, Guid userId)
{
    public Guid ConversationId { get; private set; } = conversationId;
    public Guid UserId { get; private set; } = userId;
    public Conversation Conversation { get; private set; } = default!;

    public Guid? LastReadMessageId { get; private set; }
    public DateTimeOffset? LastReadMessageTimeStamp { get; private set; }

    public bool MarkReadThrough(DirectMessage message)
    {
        if (message.ConversationId != ConversationId)
            throw new ArgumentException("Message belongs to a different conversation.", nameof(message));

        if (message.TimeStamp < LastReadMessageTimeStamp ||
            (message.TimeStamp == LastReadMessageTimeStamp && LastReadMessageId is Guid lastReadId &&
             message.Id.CompareTo(lastReadId) >= 0))
        {
            return false;
        }

        LastReadMessageId = message.Id;
        LastReadMessageTimeStamp = message.TimeStamp;
        return true;
    }
}
