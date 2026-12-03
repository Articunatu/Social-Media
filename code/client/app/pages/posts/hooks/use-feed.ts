import { useInfiniteQuery } from '@tanstack/react-query';
import type { FeedPost, FeedResponseServer } from '../../../models/api/post-models';
import postService from '../../../services/post-service';

function mapFeedResponseToFeedPost(item: FeedResponseServer): FeedPost {
    return {
        postId: item.post.postId,
        profile: item.profile,
        content: item.post.content,
        authorId: item.profile.id,
        createdAt: item.post.timeStamp,
        commentsCount: item.post.commentsCount,
        reactionCounts: item.post.reactionCounts ?? [],
    };
}

// Matches Constants.PAGE_SIZE used by the feed endpoint.
const feedPageSize = 15;

export function useFeed(userId: string | undefined, enabled: boolean) {
    return useInfiniteQuery({
        queryKey: ['feed', userId],
        initialPageParam: 0,
        queryFn: async ({ pageParam, signal }) => {
            const response = await postService.getFeed(pageParam, signal);
            return response.data.values.map(mapFeedResponseToFeedPost);
        },
        getNextPageParam: (lastPage, _pages, lastPageParam) =>
            lastPage.length === feedPageSize ? lastPageParam + 1 : undefined,
        enabled: !!userId && enabled,
        staleTime: 1000 * 60,
    });
}
