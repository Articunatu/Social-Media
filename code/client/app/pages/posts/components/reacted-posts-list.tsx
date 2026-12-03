"use client";

import type { UUID } from 'crypto';
import type { ProfileInfo } from '../../../models/api/user-models';
import type { FeedPost } from '../../../models/api/post-models';
import { useReactedPostsByUser } from '../hooks/use-reacted-posts-by-user';
import { reactionOptions } from '../models/reaction-options';
import PostCard from './post-card';

interface ReactedPostsListProps {
    enabled: boolean;
    userId: UUID;
    profile: ProfileInfo | undefined;
}

function getReactionLabel(type: number) {
    return reactionOptions.find((option) => option.type === type)?.label ?? 'Reaction';
}

export function ReactedPostsList({ enabled, userId, profile }: ReactedPostsListProps) {
    const reactedPostsQuery = useReactedPostsByUser(userId, 0, enabled && !!profile);

    if (!enabled) {
        return null;
    }

    return (
        <div className="flex w-full max-w-xl flex-col gap-3">
            {(!profile || reactedPostsQuery.isLoading) && <div>Loading reacted posts...</div>}
            {reactedPostsQuery.isError && <div>Failed to load reacted posts.</div>}
            {profile && reactedPostsQuery.data?.length === 0 && <div>This user has not reacted to any posts yet.</div>}

            {profile && reactedPostsQuery.data?.map((post) => {
                const feedPost: FeedPost = {
                    postId: post.postId,
                    profile,
                    content: post.content,
                    authorId: profile.id,
                    createdAt: post.timeStamp,
                    commentsCount: post.commentsCount,
                    reactionCounts: post.reactionCounts ?? [],
                };

                return (
                    <div key={post.reactionId}>
                        <span className="badge badge-primary mb-2">
                            {getReactionLabel(post.type)}
                        </span>
                        <PostCard post={feedPost} />
                    </div>
                );
            })}
        </div>
    );
}
