"use client";

import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import type { ProfileInfo } from "../../../models/api/user-models";
import { getPhotoDataUrl } from "../models/photo-data-url";

interface PostAuthorLinkProps {
    action?: ReactNode;
    children: ReactNode;
    createdAt: string;
    profile: ProfileInfo | null;
}

export function PostAuthorLink({ action, children, createdAt, profile }: PostAuthorLinkProps) {
    const profilePhotoSrc = getPhotoDataUrl(profile?.profilePhoto);
    const displayName = profile?.fullName || (profile?.tag ? `@${profile.tag}` : 'Unavailable author');

    return (
        <div className="card-body p-4 flex-row gap-4 items-start">
            {profile && (
                <Link className="avatar shrink-0" aria-label={displayName} href={`/profile/${profile.id}`}>
                    <div className="h-12 w-12 overflow-hidden rounded-full border-2 border-black pokeshadow">
                        {profilePhotoSrc && (
                            <Image
                                src={profilePhotoSrc}
                                alt=""
                                width={48}
                                height={48}
                                className="h-full w-full object-cover"
                                unoptimized
                            />
                        )}
                    </div>
                </Link>
            )}

            <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    {profile ? (
                        <>
                            <Link className="font-bold text-black hover:underline" href={`/profile/${profile.id}`}>
                                {displayName}
                            </Link>
                            {profile.fullName && profile.tag && (
                                <Link className="text-sm text-gray-700 hover:underline" href={`/profile/${profile.id}`}>
                                    @{profile.tag}
                                </Link>
                            )}
                        </>
                    ) : (
                        <span className="font-bold">{displayName}</span>
                    )}
                    <time className="basis-full text-xs text-gray-600 sm:basis-auto" dateTime={createdAt}>
                        {new Date(createdAt).toLocaleString()}
                    </time>
                    {action}
                </div>
                {children}
            </div>
        </div>
    );
}
