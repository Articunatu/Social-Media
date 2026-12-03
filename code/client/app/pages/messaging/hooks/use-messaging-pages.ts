import { useInfiniteQuery } from '@tanstack/react-query';
import type { UUID } from 'crypto';
import type { PagedFeed } from '@/app/models/paging-models';
import { messagingService } from '@/app/services/messaging-service';

// Matches Constants.PAGE_SIZE used by both Messaging list endpoints.
const pageSize = 15;

function nextPage<T>(lastPage: PagedFeed<T>, _pages: PagedFeed<T>[], pageNumber: number) {
    return lastPage.values.length === pageSize ? pageNumber + 1 : undefined;
}

export function useConversations(userId: string) {
    return useInfiniteQuery({
        queryKey: ['conversations', userId],
        initialPageParam: 0,
        queryFn: ({ pageParam, signal }) => messagingService.getConversations(pageParam, signal),
        getNextPageParam: nextPage,
    });
}

export function useConversationMessages(userId: string, conversationId: UUID) {
    return useInfiniteQuery({
        queryKey: ['conversation-messages', userId, conversationId],
        initialPageParam: 0,
        queryFn: ({ pageParam, signal }) => messagingService.getMessages(conversationId, pageParam, signal),
        getNextPageParam: nextPage,
        refetchInterval: 15_000,
        refetchIntervalInBackground: false,
    });
}

export function collectPages<T extends { id: UUID }>(pages: PagedFeed<T>[] = []) {
    const items = new Map<UUID, T>();
    for (const page of pages) {
        for (const item of page.values) {
            if (!items.has(item.id)) {
                items.set(item.id, item);
            }
        }
    }
    return Array.from(items.values());
}
