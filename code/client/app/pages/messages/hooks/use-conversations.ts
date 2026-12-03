import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type { UUID } from 'crypto';
import type { PagedFeed } from '@/app/models/paging-models';
import { messageService } from '@/app/services/message-service';

// The API returns at most 15 items and has no separate next-page flag.
const pageSize = 15;

export function nextMessagePage(page: PagedFeed<unknown>) {
    return page.values.length === pageSize ? page.index + 1 : undefined;
}

export function conversationKey(userId: UUID) {
    return ['conversations', userId] as const;
}

export function useConversations(userId: UUID) {
    const client = useQueryClient();
    const queryKey = conversationKey(userId);

    const list = useInfiniteQuery({
        queryKey,
        initialPageParam: 0,
        queryFn: async ({ pageParam, signal }) =>
            (await messageService.getConversations(pageParam, signal)).data,
        getNextPageParam: nextMessagePage,
    });

    const create = useMutation({
        mutationFn: async (participantIds: UUID[]) =>
            (await messageService.createConversation(participantIds)).data,
        onSuccess: () => { void client.invalidateQueries({ queryKey }); },
    });

    return { list, create };
}
