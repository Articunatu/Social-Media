'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import type { UUID } from 'crypto';
import { useAuth } from '@/app/authentication/auth-provider';
import { useConversations } from './hooks/use-conversations';
import { useParticipantNames } from './hooks/use-participant-names';
import { NewConversationForm } from './components/new-conversation-form';
import { MessageThread } from './components/message-thread';

function Inbox({ userId }: { userId: UUID }) {
    const searchParams = useSearchParams();
    const recipient = searchParams.get('to');
    const recipientId = recipient && /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(recipient)
        ? recipient.toLowerCase() as UUID : undefined;
    const [selectedId, setSelectedId] = useState<UUID>();
    const { list, create } = useConversations(userId);
    const byId = new Map(list.data?.pages.flatMap(({ values }) =>
        values.map((conversation) => [conversation.id, conversation] as const)));
    if (create.data && !byId.has(create.data.id)) byId.set(create.data.id, create.data);

    const conversations = [...byId.values()];
    const selected = selectedId ? byId.get(selectedId) : undefined;
    const participantIds = new Set(conversations.flatMap(({ participantIds }) => participantIds));
    participantIds.delete(userId);
    const names = useParticipantNames(userId, [...participantIds]);

    return (
        <main className="mx-auto max-w-5xl space-y-4 p-4 sm:p-6">
            <header className="flex items-center justify-between gap-3">
                <h1 className="text-3xl font-bold">Messages</h1>
                <Link className="btn btn-sm btn-outline" href="/">Feed</Link>
            </header>
            <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
                <aside className="min-w-0 space-y-4 rounded-lg border-2 border-black bg-base-100 p-4">
                    <NewConversationForm key={recipientId} userId={userId} recipientId={recipientId}
                        isCreating={create.isPending} hasError={create.isError}
                        onCreate={(ids) => create.mutate(ids, {
                            onSuccess: (conversation) => setSelectedId(conversation.id),
                        })} />
                    <nav aria-label="Conversations" className="space-y-2 border-t border-base-300 pt-4">
                        <div className="flex items-center justify-between gap-2">
                            <h2 className="text-lg font-bold">Conversations</h2>
                            <button type="button" className="btn btn-sm btn-outline" disabled={list.isFetching}
                                onClick={() => void list.refetch()}>
                                Refresh
                            </button>
                        </div>
                        {list.isPending && <p role="status">Loading conversations…</p>}
                        {list.isError && <p role="alert" className="text-error">Could not load conversations.</p>}
                        {list.isSuccess && !conversations.length && <p>No conversations yet.</p>}
                        {conversations.map(({ id, participantIds }) => (
                            <button key={id} type="button" aria-pressed={id === selectedId}
                                className={`btn h-auto min-h-10 w-full justify-start whitespace-normal py-2 text-left [overflow-wrap:anywhere] ${id === selectedId ? 'btn-primary' : 'btn-ghost'}`}
                                onClick={() => setSelectedId(id)}>
                                {participantIds.filter((id) => id !== userId).map((id) => names.get(id)).join(', ')}
                            </button>
                        ))}
                        {list.hasNextPage && (
                            <button type="button" className="btn btn-sm btn-outline" disabled={list.isFetching}
                                onClick={() => void list.fetchNextPage()}>
                                Load more conversations
                            </button>
                        )}
                    </nav>
                </aside>
                {selected ? <MessageThread key={selected.id} userId={userId} conversation={selected} names={names} />
                    : <p className="rounded-lg border border-base-300 bg-base-100 p-4">Select or start a conversation.</p>}
            </div>
        </main>
    );
}

export function MessagesPage() {
    const auth = useAuth();
    const userId = auth?.user?.userId.toLowerCase() as UUID | undefined;

    if (auth?.loading) return <p className="p-4" role="status">Loading session…</p>;
    if (!userId) return <Link className="btn btn-primary m-4" href="/">Sign in to view messages</Link>;

    return <Inbox key={userId} userId={userId} />;
}
