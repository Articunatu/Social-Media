'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { Conversation } from '@/app/models/api/messaging-models';
import { useAuth } from '@/app/authentication/auth-provider';
import { ConversationThread } from './components/conversation-thread';
import { NewConversationForm } from './components/new-conversation-form';
import { collectPages, useConversations } from './hooks/use-messaging-pages';
import { useParticipantNames } from './hooks/use-participant-names';

function Inbox({ userId }: { userId: string }) {
    const inbox = useConversations(userId);
    const [selection, setSelection] = useState<Conversation | null>(null);
    const [creating, setCreating] = useState(false);
    const conversations = collectPages(inbox.data?.pages);
    const selected = conversations.find(({ id }) => id === selection?.id) ?? selection;
    const displayed = selected && !conversations.some(({ id }) => id === selected.id)
        ? [selected, ...conversations]
        : conversations;
    const nameFor = useParticipantNames(displayed, userId);

    const openConversation = (conversation: Conversation) => {
        setCreating(false);
        setSelection(conversation);
    };

    return (
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
            <section className={`min-w-0 space-y-3 rounded-lg border border-base-300 bg-base-100 p-4 ${selected || creating ? 'hidden lg:block' : ''}`}>
                <h2 className="text-lg font-semibold">Conversations</h2>
                <button type="button" className="btn btn-sm btn-primary" onClick={() => { setSelection(null); setCreating(true); }}>
                    New conversation
                </button>
                {inbox.isPending && <p role="status">Loading conversations…</p>}
                {inbox.isError && (
                    <div className="space-y-2">
                        <p role="alert">Could not load conversations.</p>
                        {!inbox.isFetchNextPageError && (
                            <button type="button" className="btn btn-sm" onClick={() => void inbox.refetch()}>Try again</button>
                        )}
                    </div>
                )}
                {inbox.isSuccess && !displayed.length && <p>No conversations yet.</p>}
                {!!displayed.length && (
                    <ul className="space-y-1">
                        {displayed.map((conversation) => (
                            <li key={conversation.id}>
                                <button
                                    type="button"
                                    className={`w-full rounded-md px-3 py-2 text-left [overflow-wrap:anywhere] ${selected?.id === conversation.id ? 'bg-primary text-primary-content' : 'hover:bg-base-200'}`}
                                    aria-current={selected?.id === conversation.id ? 'true' : undefined}
                                    onClick={() => openConversation(conversation)}
                                >
                                    {conversation.participantIds.filter((id) => id !== userId).map(nameFor).join(', ')}
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
                {inbox.hasNextPage && (
                    <button type="button" className="btn btn-sm" disabled={inbox.isFetching} onClick={() => void inbox.fetchNextPage()}>
                        {inbox.isFetchingNextPage ? 'Loading…' : 'Load more conversations'}
                    </button>
                )}
            </section>
            {creating && (
                <div className="min-w-0 space-y-2">
                    <button type="button" className="btn btn-sm" onClick={() => setCreating(false)}>Back to conversations</button>
                    <NewConversationForm userId={userId} onCreated={openConversation} />
                </div>
            )}
            {selected && (
                <ConversationThread key={selected.id} conversation={selected} userId={userId} nameFor={nameFor} onBack={() => setSelection(null)} />
            )}
            {!selected && !creating && <p className="hidden p-4 lg:block">Select a conversation to view its messages.</p>}
        </div>
    );
}

export default function MessagingPage() {
    const auth = useAuth();

    return (
        <main className="min-h-screen bg-base-200">
            <div className="mx-auto max-w-5xl space-y-4 p-4">
                <header className="flex flex-wrap items-center gap-3">
                    <Link href="/" className="btn btn-sm">Back to feed</Link>
                    <h1 className="text-2xl font-bold">Messages</h1>
                </header>
                {auth?.user?.userId ? (
                    <Inbox key={auth.user.userId} userId={auth.user.userId} />
                ) : auth?.loading ? (
                    <p role="status">Checking your session…</p>
                ) : (
                    <p><Link className="link" href="/">Log in</Link> to view your messages.</p>
                )}
            </div>
        </main>
    );
}
