import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type { UUID } from 'crypto';
import { messageService } from '@/app/services/message-service';
import { conversationKey, nextMessagePage } from './use-conversations';

export function useMessageThread(userId: UUID, conversationId: UUID) {
    const client = useQueryClient();
    const queryKey = ['messages', userId, conversationId];

    const history = useInfiniteQuery({
        queryKey,
        initialPageParam: 0,
        queryFn: async ({ pageParam, signal }) =>
            (await messageService.getMessages(conversationId, pageParam, signal)).data,
        getNextPageParam: nextMessagePage,
    });

    const send = useMutation({
        mutationFn: (content: string) => messageService.send(conversationId, content),
        onSuccess: () => { void client.invalidateQueries({ queryKey }); },
    });

    const markRead = useMutation({
        mutationFn: async (messageId: UUID) => {
            await messageService.markRead(conversationId, messageId);
            return { messageId };
        },
        onSuccess: () => { void client.invalidateQueries({ queryKey: conversationKey(userId) }); },
    });

    return { history, send, markRead };
}
