import { useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { UUID } from 'crypto';
import type { ProfileInfo } from '@/app/models/api/user-models';
import userService from '@/app/services/user-service';
import { useSearchUsers } from '../../posts/hooks/use-search-users';

interface NewConversationFormProps {
    userId: UUID;
    recipientId?: UUID;
    isCreating: boolean;
    hasError: boolean;
    onCreate: (participantIds: UUID[]) => void;
}

export function NewConversationForm({
    userId, recipientId, isCreating, hasError, onCreate,
}: NewConversationFormProps) {
    const [searchText, setSearchText] = useState('');
    const [selected, setSelected] = useState<ProfileInfo[]>([]);
    const [includeRecipient, setIncludeRecipient] = useState(true);
    const search = useSearchUsers();
    const recipient = useQuery({
        queryKey: ['new-message-recipient', userId, recipientId],
        queryFn: async () => (await userService.getProfile(recipientId!)).data.profile,
        enabled: !!recipientId && recipientId !== userId && includeRecipient,
        retry: false,
    });
    const preselected = includeRecipient ? recipient.data : undefined;
    const participants = preselected
        ? [preselected, ...selected.filter(({ id }) => id !== preselected.id)]
        : selected;
    const matches = search.data?.filter((profile) =>
        profile.id !== userId && !participants.some(({ id }) => id === profile.id));

    function searchProfiles(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (searchText.trim()) search.mutate(searchText.trim());
    }

    return (
        <section className="space-y-3">
            <h2 className="text-lg font-bold">New conversation</h2>
            <form className="flex gap-2" onSubmit={searchProfiles}>
                <input aria-label="Search users" className="input input-bordered min-w-0 flex-1"
                    placeholder="Name or tag" value={searchText} type="search"
                    onChange={(event) => setSearchText(event.target.value)} />
                <button className="btn btn-outline" disabled={!searchText.trim() || search.isPending}>
                    Search
                </button>
            </form>
            {search.isError && <p role="alert">Could not search users. Try again.</p>}
            {matches?.length === 0 && <p>No matching users to add.</p>}
            {!!matches?.length && (
                <ul className="max-h-48 space-y-1 overflow-y-auto">
                    {matches.map((profile) => (
                        <li key={profile.id}>
                            <button type="button" className="btn btn-sm btn-ghost h-auto min-h-8 whitespace-normal text-left"
                                onClick={() => setSelected([...selected, profile])}>
                                Add {profile.fullName} (@{profile.tag})
                            </button>
                        </li>
                    ))}
                </ul>
            )}
            {includeRecipient && recipient.isFetching && <p role="status">Loading recipient…</p>}
            {includeRecipient && recipient.isError && <p role="alert">Could not load the recipient.</p>}
            {!!participants.length && (
                <ul aria-label="Selected recipients" className="flex flex-wrap gap-2">
                    {participants.map(({ id, tag }) => (
                        <li key={id}>
                            <button type="button" className="btn btn-sm btn-outline"
                                onClick={() => {
                                    if (id === recipientId) setIncludeRecipient(false);
                                    setSelected(selected.filter((profile) => profile.id !== id));
                                }}>
                                Remove @{tag}
                            </button>
                        </li>
                    ))}
                </ul>
            )}
            {hasError && <p role="alert" className="text-error">Could not create the conversation. Try again.</p>}
            <button type="button" className="btn btn-primary" disabled={isCreating || !participants.length}
                onClick={() => onCreate(participants.map(({ id }) => id))}>
                {isCreating ? 'Creating…' : 'Start conversation'}
            </button>
        </section>
    );
}
