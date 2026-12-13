'use client';

import { useState } from 'react';
import { createTagSchema, TAG_NAME_MAX_LENGTH } from '@todo/shared';
import { useCreateTag, useTags } from '@/hooks/useTags';
import { ApiRequestError } from '@/lib/api';
import { TagChip } from './TagChip';

interface TagPickerProps {
  /** Ids of the selected tags. */
  value: string[];
  onChange: (tagIds: string[]) => void;
}

/** Tick the tags for a task, or type a name to create a new tag and tick it. */
export function TagPicker({ value, onChange }: TagPickerProps) {
  const tags = useTags();
  const createTag = useCreateTag();
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);

  function toggle(id: string) {
    onChange(value.includes(id) ? value.filter((tagId) => tagId !== id) : [...value, id]);
  }

  function addTag() {
    const parsed = createTagSchema.safeParse({ name });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Enter a tag name.');
      return;
    }

    // An existing tag with that name is simply ticked.
    const existing = tags.data?.find(
      (tag) => tag.name.toLowerCase() === parsed.data.name.toLowerCase(),
    );
    if (existing) {
      if (!value.includes(existing.id)) onChange([...value, existing.id]);
      setName('');
      return;
    }

    createTag.mutate(parsed.data, {
      onSuccess: (created) => {
        onChange([...value, created.id]);
        setName('');
      },
      onError: (cause) =>
        setError(
          cause instanceof ApiRequestError && cause.code === 'tag_name_taken'
            ? 'You already have a tag with that name.'
            : 'Could not create the tag. Please try again.',
        ),
    });
  }

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="text-sm font-medium">Tags</legend>

      {tags.isPending && (
        <p role="status" className="text-sm opacity-60">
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
        <p className="text-sm opacity-60">No tags yet. Create one below.</p>
      )}

      {tags.data && tags.data.length > 0 && (
        <div className="flex flex-wrap gap-x-3 gap-y-1.5">
          {tags.data.map((tag) => (
            <label key={tag.id} className="flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={value.includes(tag.id)}
                onChange={() => toggle(tag.id)}
                className="h-4 w-4"
              />
              <TagChip name={tag.name} color={tag.color} />
            </label>
          ))}
        </div>
      )}

      <div className="flex gap-2">
        <label htmlFor="new-tag-name" className="sr-only">
          New tag name
        </label>
        <input
          id="new-tag-name"
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            if (error) setError(null);
          }}
          onKeyDown={(event) => {
            // Enter adds the tag instead of saving the whole task form.
            if (event.key === 'Enter') {
              event.preventDefault();
              addTag();
            }
          }}
          maxLength={TAG_NAME_MAX_LENGTH}
          placeholder="New tag"
          autoComplete="off"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? 'new-tag-error' : undefined}
          className="min-w-0 flex-1 rounded-md border border-foreground/20 bg-transparent px-3 py-1.5 text-sm outline-none focus:border-foreground/60"
        />
        <button
          type="button"
          onClick={addTag}
          disabled={createTag.isPending}
          className="rounded-md border border-foreground/20 px-3 py-1.5 text-sm disabled:opacity-60"
        >
          Add tag
        </button>
      </div>
      {error && (
        <p id="new-tag-error" role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
    </fieldset>
  );
}
