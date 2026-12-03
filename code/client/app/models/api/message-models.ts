import type { UUID } from 'crypto';

export interface Conversation {
    id: UUID;
    participantIds: UUID[];
    lastReadMessageId: UUID | null;
}

export interface DirectMessage {
    id: UUID;
    conversationId: UUID;
    authorId: UUID;
    content: string;
    timeStamp: string;
}
