import { useMutation } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import type { UUID } from 'crypto';
import userService from '@/app/services/user-service';

export function DeleteAccountForm({ userId }: { userId: UUID }) {
    const [isConfirming, setIsConfirming] = useState(false);
    const [confirmation, setConfirmation] = useState('');
    const deletion = useMutation({
        mutationFn: () => userService.deleteAccount({ id: userId }),
        onSuccess: () => {
            localStorage.removeItem('jwt');
            window.location.replace('/');
        },
    });

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (confirmation === 'DELETE' && !deletion.isPending) deletion.mutate();
    }

    if (!isConfirming) {
        return (
            <button type="button" className="btn btn-sm btn-outline btn-error self-start"
                onClick={() => setIsConfirming(true)}>
                Delete account
            </button>
        );
    }

    return (
        <form className="w-full space-y-3 rounded-lg border border-error bg-base-100 p-4" onSubmit={submit}>
            <h2 className="text-lg font-bold">Delete your account</h2>
            <p>This action is permanent.</p>
            <label className="form-control gap-1">
                <span>Type DELETE to confirm.</span>
                <input className="input input-bordered" autoComplete="off" disabled={deletion.isPending}
                    value={confirmation} onChange={(event) => setConfirmation(event.target.value)} />
            </label>
            {deletion.isError && <p role="alert" className="text-error">Could not delete your account. Try again.</p>}
            <div className="flex flex-wrap gap-2">
                <button type="submit" className="btn btn-error"
                    disabled={confirmation !== 'DELETE' || deletion.isPending}>
                    {deletion.isPending ? 'Deleting…' : 'Permanently delete account'}
                </button>
                <button type="button" className="btn btn-ghost" disabled={deletion.isPending}
                    onClick={() => {
                        deletion.reset();
                        setConfirmation('');
                        setIsConfirming(false);
                    }}>
                    Cancel
                </button>
            </div>
        </form>
    );
}
