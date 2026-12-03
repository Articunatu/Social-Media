import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useId, useState, type FormEvent } from 'react';
import type { UUID } from 'crypto';
import { messagingService } from '@/app/services/messaging-service';

interface Props {
    userId: string;
    conversationId: UUID;
}

export function MessageForm({ userId, conversationId }: Props) {
    const inputId = useId();
    const [content, setContent] = useState('');
    const queryClient = useQueryClient();
    const send = useMutation({
        mutationFn: (text: string) => messagingService.sendMessage(conversationId, text),
        onSuccess: async () => {
            setContent('');
            await queryClient.invalidateQueries({ queryKey: ['conversation-messages', userId, conversationId] });
        },
    });

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const text = content.trim();
        if (text && !send.isPending) send.mutate(text);
    };

    return (
        <form className="space-y-2 border-t border-base-300 pt-4" onSubmit={handleSubmit}>
            <label htmlFor={inputId} className="block text-sm font-medium">Message</label>
            <textarea
                id={inputId}
                className="textarea textarea-bordered w-full"
                rows={3}
                required
                readOnly={send.isPending}
                value={content}
                onChange={(event) => setContent(event.target.value)}
            />
            {send.isError && <p role="alert">Could not send your message. Try again.</p>}
            <button type="submit" className="btn btn-primary" disabled={send.isPending || !content.trim()}>
                {send.isPending ? 'Sending…' : 'Send'}
            </button>
        </form>
    );
}
