'use client';

import { useState } from 'react';
import { PROJECT_COLORS, TAG_NAME_MAX_LENGTH, updateTagSchema, type Tag } from '@todo/shared';
import { useToast } from '@/components/ui/ToastProvider';
import { useDeleteTag, useUpdateTag } from '@/hooks/useTags';
import { ApiRequestError } from '@/lib/api';
import { colorName } from '@/lib/colors';

const fieldClass =
  'rounded-md border border-foreground/20 bg-transparent px-2 py-1 text-sm outline-none ' +
  'focus:border-foreground/60';

/** One tag in the manage-tags dialog: rename, recolour or delete it. */
export function TagManageRow({ tag }: { tag: Tag }) {
  const updateTag = useUpdateTag();
  const deleteTag = useDeleteTag();
  const toast = useToast();
  const [name, setName] = useState(tag.name);
  const [confirming, setConfirming] = useState(false);

  function save(patch: { name?: string; color?: string }) {
    const parsed = updateTagSchema.safeParse(patch);
    if (!parsed.success) {
      toast({ tone: 'error', message: parsed.error.issues[0]?.message ?? 'Check the tag.' });
      setName(tag.name);
      return;
    }

    updateTag.mutate(
      { id: tag.id, patch: parsed.data },
      {
        onError: (cause) => {
          setName(tag.name);
          toast({
            tone: 'error',
            message:
              cause instanceof ApiRequestError && cause.code === 'tag_name_taken'
                ? 'You already have a tag with that name.'
                : 'Could not save the tag.',
          });
        },
      },
    );
  }

  function saveName() {
    if (name.trim() !== tag.name) save({ name });
  }

  return (
    <li className="flex items-center gap-2">
      <span
        aria-hidden="true"
        style={{ backgroundColor: tag.color }}
        className="h-3 w-3 shrink-0 rounded-full"
      />
      <input
        value={name}
        onChange={(event) => setName(event.target.value)}
        onBlur={saveName}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            saveName();
          }
        }}
        maxLength={TAG_NAME_MAX_LENGTH}
        aria-label={`Name of tag "${tag.name}"`}
        className={`${fieldClass} min-w-0 flex-1`}
      />
      <select
        value={tag.color}
        onChange={(event) => save({ color: event.target.value })}
        aria-label={`Colour of tag "${tag.name}"`}
        className={fieldClass}
      >
        {PROJECT_COLORS.map((color) => (
          <option key={color} value={color}>
            {colorName(color)}
          </option>
        ))}
      </select>
      {confirming ? (
        <>
          <button
            type="button"
            onClick={() =>
              deleteTag.mutate(tag.id, {
                onError: () => toast({ tone: 'error', message: `Could not delete “${tag.name}”.` }),
              })
            }
            className="rounded-md bg-red-600 px-2 py-1 text-sm font-medium text-white"
          >
            Confirm
          </button>
          <button
            type="button"
            onClick={() => setConfirming(false)}
            className="rounded-md border border-foreground/20 px-2 py-1 text-sm"
          >
            Keep
          </button>
        </>
      ) : (
        <button
          type="button"
          onClick={() => setConfirming(true)}
          aria-label={`Delete tag "${tag.name}"`}
          className="rounded-md border border-red-500/50 px-2 py-1 text-sm text-red-600"
        >
          Delete
        </button>
      )}
    </li>
  );
}
