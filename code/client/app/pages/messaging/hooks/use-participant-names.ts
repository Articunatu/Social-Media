import { useQueries } from '@tanstack/react-query';
import type { Conversation } from '@/app/models/api/messaging-models';
import userService from '@/app/services/user-service';

export function useParticipantNames(conversations: Conversation[], userId: string) {
    const ids = [...new Set(conversations.flatMap(({ participantIds }) => participantIds))]
        .filter((id) => id !== userId);
    const profiles = useQueries({
        queries: ids.map((id) => ({
            queryKey: ['profile', id],
            queryFn: async () => (await userService.getProfile(id)).data,
            staleTime: 60_000,
            retry: false,
        })),
    });

    return (id: string) => {
        if (id === userId) return 'You';
        const profile = profiles[ids.findIndex((participantId) => participantId === id)]?.data?.profile;
        return profile?.fullName || (profile?.tag ? `@${profile.tag}` : 'Participant');
    };
}
