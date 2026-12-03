import type { UUID } from 'crypto';
import type { Conversation } from '@/app/models/api/message-models';
import { useMessageThread } from '../hooks/use-message-thread';
import { MessageComposer } from './message-composer';

interface MessageThreadProps {
    userId: UUID;
    conversation: Conversation;
    names: Map<UUID, string>;
}

export function MessageThread({ userId, conversation, names }: MessageThreadProps) {
    const { history, send, markRead } = useMessageThread(userId, conversation.id);
    const latest = history.data?.pages[0]?.values[0];
    const messages = [...new Map(history.data?.pages.flatMap(({ values }) =>
        values.map((message) => [message.id, message] as const))).values()].reverse();
    const participants = conversation.participantIds.filter((id) => id !== userId);

    return (
        <section className="min-w-0 space-y-4 rounded-lg border-2 border-black bg-base-100 p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
                <h2 className="min-w-0 text-lg font-bold [overflow-wrap:anywhere]">
                    {participants.map((id) => names.get(id)).join(', ')}
                </h2>
                <button type="button" className="btn btn-sm btn-outline" disabled={history.isFetching}
                    onClick={() => void history.refetch()}>
                    Refresh messages
                </button>
            </div>

            {history.isPending && <p role="status">Loading messages…</p>}
            {history.isError && <p role="alert" className="text-error">Could not load messages.</p>}
            {history.isSuccess && !messages.length && <p>No messages yet.</p>}
            {history.hasNextPage && (
                <button type="button" className="btn btn-sm btn-outline" disabled={history.isFetching}
                    onClick={() => void history.fetchNextPage()}>
                    Load older messages
                </button>
            )}
            <ol aria-label="Message history" className="space-y-3">
                {messages.map((message) => {
                    const isOwnMessage = message.authorId === userId;
                    return (
                        <li key={message.id} className={isOwnMessage ? 'chat chat-end' : 'chat chat-start'}>
                            <div className="chat-header flex min-w-0 flex-wrap items-baseline gap-x-2 [overflow-wrap:anywhere]">
                                <span className="font-semibold">{isOwnMessage ? 'You' : names.get(message.authorId)}</span>
                                <time className="text-sm opacity-75" dateTime={message.timeStamp}>
                                    {new Date(message.timeStamp).toLocaleString()}
                                </time>
                            </div>
                            <p className={`chat-bubble min-w-0 whitespace-pre-wrap [overflow-wrap:anywhere] ${isOwnMessage ? 'chat-bubble-primary' : ''}`}>
                                {message.content}
                            </p>
                        </li>
                    );
                })}
            </ol>
            {latest && latest.id !== conversation.lastReadMessageId && latest.id !== markRead.data?.messageId && (
                <button type="button" className="btn btn-sm btn-outline" disabled={markRead.isPending}
                    onClick={() => markRead.mutate(latest.id)}>
                    {markRead.isPending ? 'Saving…' : 'Mark as read'}
                </button>
            )}
            {markRead.isError && <p role="alert" className="text-error">Could not save your read status. Try again.</p>}
            {latest && (latest.id === conversation.lastReadMessageId || latest.id === markRead.data?.messageId) && (
                <p className="text-sm text-base-content/75" role="status">You’re up to date.</p>
            )}
            {history.data && (
                <MessageComposer isSending={send.isPending} hasError={send.isError}
                    onSend={(content, onSuccess) => send.mutate(content, { onSuccess })} />
            )}
        </section>
    );
}
