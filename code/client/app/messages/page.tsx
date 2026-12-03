import { Suspense } from 'react';
import { MessagesPage } from '@/app/pages/messages/messages-page';

export default function MessagesRoute() {
    return (
        <Suspense fallback={<p className="p-4" role="status">Loading messages…</p>}>
            <MessagesPage />
        </Suspense>
    );
}
