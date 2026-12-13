'use client';

import { useTags } from '@/hooks/useTags';
import { TagChip } from './TagChip';

/** The chips for a task's tags. Shows nothing until the tag list has loaded. */
export function TaskTags({ tagIds }: { tagIds: string[] }) {
  const tags = useTags();
  if (tagIds.length === 0 || !tags.data) return null;

  const chips = tags.data.filter((tag) => tagIds.includes(tag.id));
  if (chips.length === 0) return null;

  return (
    <span className="flex flex-wrap items-center gap-1">
      <span className="sr-only">Tags:</span>
      {chips.map((tag) => (
        <TagChip key={tag.id} name={tag.name} color={tag.color} />
      ))}
    </span>
  );
}
