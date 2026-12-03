import type { UUID } from 'crypto';
import type { Conversation, DirectMessage } from '../models/api/messaging-models';
import type { PagedFeed } from '../models/paging-models';
import api from './api';

const conversationsUrl = '/messages/conversations';

export const messagingService = {
    async getConversations(pageNumber: number, signal: AbortSignal) {
        const { data } = await api.get<PagedFeed<Conversation>>(conversationsUrl, {
            params: { pageNumber }, signal,
        });
        return data;
    },

    async getMessages(conversationId: UUID, pageNumber: number, signal: AbortSignal) {
        const { data } = await api.get<PagedFeed<DirectMessage>>(`${conversationsUrl}/${conversationId}/messages`, {
            params: { pageNumber }, signal,
        });
        return data;
    },

    async createConversation(participantIds: UUID[]) {
        const { data } = await api.post<Conversation>(conversationsUrl, { participantIds });
        return data;
    },

    async sendMessage(conversationId: UUID, content: string) {
        const { data } = await api.post<DirectMessage>('/messages/send', { conversationId, content });
        return data;
    },

    async markRead(conversationId: UUID, messageId: UUID) {
        await api.put(`${conversationsUrl}/${conversationId}/read-through/${messageId}`);
    },
};
