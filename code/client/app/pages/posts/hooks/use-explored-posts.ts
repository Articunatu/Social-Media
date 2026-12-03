import { useQuery } from '@tanstack/react-query';
import type { FeedPost } from '../../../models/api/post-models';
import postService from '../../../services/post-service';

export function useExploredPosts(enabled: boolean = false) {
    return useQuery<FeedPost[], Error>({
        queryKey: ['explored-posts'],
        queryFn: async () => {
            const response = await postService.getExploredPosts();
            if (response.status === 204) return [];

            return response.data.profileFeed.values.map((post) => ({
                postId: post.postId,
                profile: post.profile ?? null,
                authorId: post.authorId ?? null,
                content: post.content,
                createdAt: post.timeStamp,
                commentsCount: post.commentsCount,
                reactionCounts: post.reactionCounts ?? [],
            }));
        },
        enabled,
        staleTime: 1000 * 60,
    });
}
