import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useId, useState, type FormEvent } from 'react';
import type { Conversation } from '@/app/models/api/messaging-models';
import type { ProfileInfo } from '@/app/models/api/user-models';
import { messagingService } from '@/app/services/messaging-service';
import userService from '@/app/services/user-service';

interface Props {
    userId: string;
    onCreated: (conversation: Conversation) => void;
}

export function NewConversationForm({ userId, onCreated }: Props) {
    const inputId = useId();
    const [searchText, setSearchText] = useState('');
    const [recipients, setRecipients] = useState<ProfileInfo[]>([]);
    const queryClient = useQueryClient();
    const search = useMutation({
        mutationFn: async (text: string) => (
            await userService.searchUsers({ filter: { index: 0, order: 'Tag', searchText: text } })
        ).data,
    });
    const create = useMutation({
        mutationFn: () => messagingService.createConversation(recipients.map(({ id }) => id)),
        onSuccess: (conversation) => {
            void queryClient.invalidateQueries({ queryKey: ['conversations', userId] });
            onCreated(conversation);
        },
    });
    const results = search.data?.filter((profile) => profile.id !== userId
        && !recipients.some(({ id }) => id === profile.id));

    const handleSearch = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const text = searchText.trim();
        if (text) search.mutate(text);
    };

    return (
        <section className="space-y-4 rounded-lg border border-base-300 bg-base-100 p-4" aria-label="New conversation">
            <form onSubmit={handleSearch}>
                <label htmlFor={inputId} className="mb-1 block text-sm font-medium">Find recipients</label>
                <div className="flex gap-2">
                    <input
                        id={inputId}
                        type="search"
                        className="input input-bordered min-w-0 flex-1"
                        value={searchText}
                        onChange={(event) => setSearchText(event.target.value)}
                    />
                    <button className="btn btn-primary" disabled={search.isPending || !searchText.trim()}>Search</button>
                </div>
            </form>
            {search.isPending && <p role="status">Searching…</p>}
            {search.isError && <p role="alert">Could not search for recipients. Try again.</p>}
            {results?.length === 0 && <p role="status">No additional recipients found.</p>}
            {!!results?.length && (
                <ul className="space-y-1">
                    {results.map((profile) => (
                        <li key={profile.id}>
                            <button
                                type="button"
                                className="btn btn-sm btn-ghost h-auto min-h-8 max-w-full whitespace-normal text-left [overflow-wrap:anywhere]"
                                disabled={create.isPending}
                                onClick={() => setRecipients([...recipients, profile])}
                            >
                                Add {profile.fullName || profile.tag} (@{profile.tag})
                            </button>
                        </li>
                    ))}
                </ul>
            )}
            {!!recipients.length && (
                <ul className="flex flex-wrap gap-2" aria-label="Selected recipients">
                    {recipients.map((profile) => (
                        <li key={profile.id} className="min-w-0">
                            <button
                                type="button"
                                className="btn btn-sm h-auto min-h-8 max-w-full whitespace-normal [overflow-wrap:anywhere]"
                                disabled={create.isPending}
                                onClick={() => setRecipients(recipients.filter(({ id }) => id !== profile.id))}
                            >
                                Remove @{profile.tag}
                            </button>
                        </li>
                    ))}
                </ul>
            )}
            {create.isError && <p role="alert">Could not start the conversation. Try again.</p>}
            <button type="button" className="btn btn-primary" disabled={!recipients.length || create.isPending} onClick={() => create.mutate()}>
                {create.isPending ? 'Starting…' : 'Start conversation'}
            </button>
        </section>
    );
}
