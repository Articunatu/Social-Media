import React from "react";

type PostCommentFormProps = {
    content: string;
    error: string | null;
    isPending: boolean;
    onChange: (value: string) => void;
    onSubmit: (event: React.FormEvent) => void;
    placeholder?: string;
};

export const PostCommentForm: React.FC<PostCommentFormProps> = ({
    content,
    error,
    isPending,
    onChange,
    onSubmit,
    placeholder = "Reply",
}) => (
    <form onSubmit={onSubmit} className="mt-3">
        <div className="flex flex-wrap items-center gap-2">
            <input
                aria-label={placeholder}
                className="input input-bordered min-w-0 flex-1"
                placeholder={placeholder}
                value={content}
                onChange={(event) => onChange(event.target.value)}
            />
            <button type="submit" className="btn btn-sm bg-base-100 border-2 border-black pokeshadow" disabled={isPending}>
                {isPending ? "Posting..." : "Send"}
            </button>
        </div>
        {error && <p className="mt-1 text-sm text-error">{error}</p>}
    </form>
);
