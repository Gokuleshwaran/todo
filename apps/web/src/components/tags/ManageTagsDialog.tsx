'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { createTagSchema, TAG_NAME_MAX_LENGTH } from '@todo/shared';
import { useCreateTag, useTags } from '@/hooks/useTags';
import { ApiRequestError } from '@/lib/api';
import { TagManageRow } from './TagManageRow';

/** Create, rename, recolour and delete tags. Deleting a tag keeps its tasks. */
export function ManageTagsDialog({ onClose }: { onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const tags = useTags();
  const createTag = useCreateTag();
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const parsed = createTagSchema.safeParse({ name });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Enter a tag name.');
      return;
    }

    createTag.mutate(parsed.data, {
      onSuccess: () => setName(''),
      onError: (cause) =>
        setError(
          cause instanceof ApiRequestError && cause.code === 'tag_name_taken'
            ? 'You already have a tag with that name.'
            : 'Could not create the tag. Please try again.',
        ),
    });
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby="manage-tags-title"
      className="m-auto w-full max-w-md rounded-lg border border-foreground/20 bg-background p-6 text-foreground backdrop:bg-black/40"
    >
      <div className="flex flex-col gap-4">
        <h2 id="manage-tags-title" className="text-lg font-semibold">
          Tags
        </h2>

        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-1">
          <div className="flex gap-2">
            <label htmlFor="manage-tags-new" className="sr-only">
              New tag name
            </label>
            <input
              id="manage-tags-new"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                if (error) setError(null);
              }}
              maxLength={TAG_NAME_MAX_LENGTH}
              placeholder="New tag"
              autoFocus
              autoComplete="off"
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? 'manage-tags-error' : undefined}
              className="min-w-0 flex-1 rounded-md border border-foreground/20 bg-transparent px-3 py-2 text-sm outline-none focus:border-foreground/60"
            />
            <button
              type="submit"
              disabled={createTag.isPending}
              className="rounded-md bg-foreground px-3 py-2 text-sm font-medium text-background disabled:opacity-60"
            >
              Add
            </button>
          </div>
          {error && (
            <p id="manage-tags-error" role="alert" className="text-sm text-red-600">
              {error}
            </p>
          )}
        </form>

        {tags.isPending && (
          <p role="status" className="text-sm opacity-70">
            Loading tags…
          </p>
        )}
        {tags.isError && (
          <p role="alert" className="text-sm text-red-600">
            Could not load tags.{' '}
            <button type="button" className="underline" onClick={() => void tags.refetch()}>
              Try again
            </button>
          </p>
        )}
        {tags.isSuccess && tags.data.length === 0 && (
          <p className="text-sm opacity-70">No tags yet.</p>
        )}
        {tags.data && tags.data.length > 0 && (
          <ul className="flex max-h-72 flex-col gap-2 overflow-y-auto">
            {tags.data.map((tag) => (
              <TagManageRow key={tag.id} tag={tag} />
            ))}
          </ul>
        )}

        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="rounded-md border border-foreground/20 px-3 py-2 text-sm"
          >
            Done
          </button>
        </div>
      </div>
    </dialog>
  );
}
