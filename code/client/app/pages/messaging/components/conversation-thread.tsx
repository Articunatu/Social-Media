import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import type { Conversation } from '@/app/models/api/messaging-models';
import { messagingService } from '@/app/services/messaging-service';
import { collectPages, useConversationMessages } from '../hooks/use-messaging-pages';
import { MessageForm } from './message-form';

interface Props {
    conversation: Conversation;
    userId: string;
    nameFor: (id: string) => string;
    onBack: () => void;
}

export function ConversationThread({ conversation, userId, nameFor, onBack }: Props) {
    const heading = useRef<HTMLHeadingElement>(null);
    const queryClient = useQueryClient();
    const thread = useConversationMessages(userId, conversation.id);
    const messages = collectPages(thread.data?.pages);
    const newest = messages[0];
    const markRead = useMutation({
        mutationFn: (messageId: NonNullable<Conversation['lastReadMessageId']>) =>
            messagingService.markRead(conversation.id, messageId),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ['conversations', userId] }),
    });
    const readThrough = markRead.isSuccess ? markRead.variables : conversation.lastReadMessageId;

    useEffect(() => {
        heading.current?.focus();
    }, []);

    return (
        <section className="min-w-0 space-y-4 rounded-lg border border-base-300 bg-base-100 p-4">
            <button type="button" className="btn btn-sm lg:hidden" onClick={onBack}>Back to conversations</button>
            <header className="space-y-2">
                <h2 ref={heading} tabIndex={-1} className="text-xl font-semibold [overflow-wrap:anywhere]">
                    {conversation.participantIds.filter((id) => id !== userId).map(nameFor).join(', ')}
                </h2>
                <div className="flex flex-wrap gap-2">
                    <button type="button" className="btn btn-sm" disabled={thread.isFetching} onClick={() => void thread.refetch()}>
                        Refresh messages
                    </button>
                    {newest && (
                        <button
                            type="button"
                            className="btn btn-sm"
                            disabled={markRead.isPending || readThrough === newest.id}
                            onClick={() => markRead.mutate(newest.id)}
                        >
                            {readThrough === newest.id ? 'Read' : 'Mark as read'}
                        </button>
                    )}
                </div>
                {markRead.isError && <p role="alert">Could not update read status. Try again.</p>}
            </header>

            {thread.isPending && <p role="status">Loading messages…</p>}
            {thread.isError && (
                <p role="alert">
                    {thread.isFetchNextPageError
                        ? 'Could not load older messages. Try again.'
                        : thread.data
                            ? 'Could not refresh messages. Try again.'
                            : 'Could not load messages. Try again.'}
                </p>
            )}
            {thread.isSuccess && !messages.length && <p>No messages yet.</p>}
            {thread.hasNextPage && (
                <button type="button" className="btn btn-sm" disabled={thread.isFetching} onClick={() => void thread.fetchNextPage()}>
                    {thread.isFetchingNextPage ? 'Loading older messages…' : 'Load older messages'}
                </button>
            )}
            {!!messages.length && (
                <ol className="space-y-3" aria-label="Messages">
                    {messages.slice().reverse().map((message) => (
                        <li key={message.id} className={`flex ${message.authorId === userId ? 'justify-end' : 'justify-start'}`}>
                            <div className="min-w-0 max-w-[90%] rounded-lg bg-base-200 px-3 py-2 [overflow-wrap:anywhere]">
                                <p className="text-sm font-semibold">{nameFor(message.authorId)}</p>
                                <p className="whitespace-pre-wrap">{message.content}</p>
                                <time dateTime={message.timeStamp} className="text-xs">{new Date(message.timeStamp).toLocaleString()}</time>
                                {readThrough === message.id && <p className="text-xs font-medium">Read through here</p>}
                            </div>
                        </li>
                    ))}
                </ol>
            )}
            {thread.data && <MessageForm userId={userId} conversationId={conversation.id} />}
        </section>
    );
}
