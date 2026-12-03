import React, { useState } from 'react';
import Link from 'next/link';
import PostCard from './components/post-card';
import NewPostForm from './components/new-post-form';
import { useAuth } from '../../authentication/auth-provider';
import { LogoutButton } from '../../authentication/logout-button';
import { useFeed } from './hooks/use-feed';
import { useExploredPosts } from './hooks/use-explored-posts';
import { UserSearch } from './components/user-search';

const FeedPage: React.FC = () => {
    const auth = useAuth();
    const userId = auth?.user?.userId;
    const [showExplored, setShowExplored] = useState(false);
    const feed = useFeed(userId, !showExplored);
    const explored = useExploredPosts(!!userId && showExplored);
    const activeQuery = showExplored ? explored : feed;
    const feedPosts = feed.data?.pages.flat();
    // Offset pages can overlap if a new post arrives between requests.
    const posts = showExplored ? explored.data : feedPosts && Array.from(
        new Map(feedPosts.map((post) => [post.postId, post])).values()
    );

    return (
        <div className="flex flex-col items-center gap-4 p-4">
            {auth?.user && (
                <div className="flex w-full max-w-2xl flex-wrap items-center justify-between gap-x-4 gap-y-2">
                    <div className="min-w-0">
                        <p className="truncate text-sm text-gray-600">Signed in as {auth.user.username}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        {userId && (
                            <Link className="btn btn-sm btn-ghost" href={`/profile/${userId}`}>
                                Profile
                            </Link>
                        )}
                        <Link className="btn btn-sm btn-ghost" href="/messages">
                            Messages
                        </Link>
                        {userId && (
                            <Link className="btn btn-sm btn-ghost" href="/change-password">
                                Password
                            </Link>
                        )}
                        <LogoutButton />
                    </div>
                </div>
            )}

            {auth?.user && <UserSearch />}

            {auth && auth.user && (
                <div className="w-full flex justify-center">
                    <NewPostForm />
                </div>
            )}
            {userId && (
                <>
                    <div className="flex gap-2" role="group" aria-label="Post view">
                        <button
                            type="button"
                            className={`btn btn-sm ${showExplored ? 'btn-ghost' : 'btn-primary'}`}
                            aria-pressed={!showExplored}
                            onClick={() => setShowExplored(false)}
                        >
                            Feed
                        </button>
                        <button
                            type="button"
                            className={`btn btn-sm ${showExplored ? 'btn-primary' : 'btn-ghost'}`}
                            aria-pressed={showExplored}
                            onClick={() => setShowExplored(true)}
                        >
                            Explore
                        </button>
                    </div>

                    {activeQuery.isPending ? (
                        <p role="status">{showExplored ? 'Loading Explore…' : 'Loading feed…'}</p>
                    ) : activeQuery.isError && !posts?.length ? (
                        <div className="flex items-center gap-2">
                            <p role="alert">{showExplored ? 'Failed to load Explore.' : 'Failed to load feed.'}</p>
                            <button type="button" className="btn btn-sm" onClick={() => void activeQuery.refetch()}>
                                Try again
                            </button>
                        </div>
                    ) : posts?.length === 0 ? (
                        <p role="status">{showExplored ? 'No posts to explore yet.' : 'Your feed is empty. Find posts in Explore.'}</p>
                    ) : (
                        <ul className="flex w-full max-w-xl flex-col items-center" aria-label={showExplored ? 'Explore posts' : 'Feed posts'}>
                            {posts?.map((post) => <PostCard key={post.postId} post={post} />)}
                        </ul>
                    )}

                    {!showExplored && feed.hasNextPage && (
                        <div className="flex flex-col items-center gap-2">
                            {feed.isFetchNextPageError && <p role="alert">Failed to load more posts.</p>}
                            <button
                                type="button"
                                className="btn btn-primary"
                                disabled={feed.isFetching}
                                onClick={() => void feed.fetchNextPage()}
                            >
                                {feed.isFetchingNextPage ? 'Loading more…' : feed.isFetchNextPageError ? 'Try again' : 'Load more'}
                            </button>
                        </div>
                    )}
                </>
            )}
        </div>
    );
};

export default FeedPage;
