import type { UUID } from 'crypto';
import type { Conversation, DirectMessage } from '../models/api/message-models';
import type { PagedFeed } from '../models/paging-models';
import api from './api';

const conversations = '/messages/conversations';

export const messageService = {
    getConversations: (pageNumber: number, signal: AbortSignal) =>
        api.get<PagedFeed<Conversation>>(conversations, { params: { pageNumber }, signal }),

    createConversation: (participantIds: UUID[]) =>
        api.post<Conversation>(conversations, { participantIds }),

    getMessages: (conversationId: UUID, pageNumber: number, signal: AbortSignal) =>
        api.get<PagedFeed<DirectMessage>>(`${conversations}/${conversationId}/messages`, {
            params: { pageNumber },
            signal,
        }),

    send: (conversationId: UUID, content: string) =>
        api.post<DirectMessage>('/messages/send', { conversationId, content }),

    markRead: (conversationId: UUID, messageId: UUID) =>
        api.put<void>(`${conversations}/${conversationId}/read-through/${messageId}`),
};
