"use client";

import Link from "next/link";
import type { UUID } from "crypto";

interface PostActionsProps {
    commentsCount: number;
    onShowReactionDetails: () => void;
    onToggleReactions: () => void;
    onToggleReply: () => void;
    postId: UUID;
    reactionLabel?: string;
    reactionsOpen: boolean;
    replyOpen: boolean;
    totalReactions: number;
}

export function PostActions({
    commentsCount,
    onShowReactionDetails,
    onToggleReactions,
    onToggleReply,
    postId,
    reactionLabel,
    reactionsOpen,
    replyOpen,
    totalReactions,
}: PostActionsProps) {
    const reactionCountLabel = `${totalReactions} ${totalReactions === 1 ? "reaction" : "reactions"}`;

    return (
        <div className="mt-3 flex flex-wrap items-center gap-2">
            <button type="button" className="btn btn-sm" aria-expanded={reactionsOpen} onClick={onToggleReactions}>
                {reactionLabel ? `React: ${reactionLabel}` : "React"}
            </button>
            {totalReactions > 0 ? (
                <button type="button" className="btn btn-sm btn-ghost" onClick={onShowReactionDetails}>
                    {reactionCountLabel}
                </button>
            ) : (
                <span className="text-sm text-gray-700">{reactionCountLabel}</span>
            )}
            <button type="button" className="btn btn-sm" aria-expanded={replyOpen} onClick={onToggleReply}>
                Reply
            </button>
            <Link className="btn btn-sm btn-ghost" href={`/posts/${postId}`}>
                {`${commentsCount} ${commentsCount === 1 ? "comment" : "comments"}`}
            </Link>
        </div>
    );
}
