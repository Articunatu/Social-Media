import { useId, useState, type FormEvent } from 'react';

interface MessageComposerProps {
    isSending: boolean;
    hasError: boolean;
    onSend: (content: string, onSuccess: () => void) => void;
}

export function MessageComposer({ isSending, hasError, onSend }: MessageComposerProps) {
    const messageId = useId();
    const [content, setContent] = useState('');

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!content.trim() || isSending) return;

        onSend(content.trim(), () => setContent(''));
    }

    return (
        <form className="space-y-2 border-t border-base-300 pt-4" onSubmit={submit}>
            <div className="form-control gap-1">
                <label className="font-semibold" htmlFor={messageId}>Message</label>
                <textarea id={messageId} className="textarea textarea-bordered" rows={3} maxLength={2000}
                    disabled={isSending} value={content}
                    onChange={(event) => setContent(event.target.value)} />
            </div>
            {hasError && <p role="alert" className="text-error">Could not send the message. Try again.</p>}
            <button type="submit" className="btn btn-primary" disabled={isSending || !content.trim()}>
                {isSending ? 'Sending…' : 'Send'}
            </button>
        </form>
    );
}
