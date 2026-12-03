import { useQueries } from '@tanstack/react-query';
import type { UUID } from 'crypto';
import userService from '@/app/services/user-service';

export function useParticipantNames(userId: UUID, participantIds: UUID[]) {
    const profiles = useQueries({
        queries: participantIds.map((id) => ({
            queryKey: ['message-participant', userId, id],
            queryFn: async () => (await userService.getProfile(id)).data.profile,
            staleTime: 60_000,
            retry: false,
        })),
    });

    return new Map(participantIds.map((id, index) => {
        const profile = profiles[index].data;
        const fallback = profiles[index].isError ? 'Unavailable user' : 'Loading user…';
        return [id, profile ? `${profile.fullName} (@${profile.tag})` : fallback];
    }));
}
