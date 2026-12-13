'use client';

import { useRef, useState } from 'react';
import { REVIEW_NOTE_MAX_LENGTH } from '@todo/shared';
import { useSaveReviewNote } from '@/hooks/useReview';

interface ReviewNoteProps {
  date: string;
  initialNote: string | null;
}

/** How long after the last keystroke the note is saved. */
const AUTOSAVE_DELAY = 800;

type SaveState = 'idle' | 'pending' | 'saved' | 'error';

const STATE_TEXT: Record<SaveState, string> = {
  idle: '',
  pending: 'Saving…',
  saved: 'Saved',
  error: 'Could not save.',
};

/**
 * The free-text note of a day. It saves by itself shortly after typing stops
 * and when the field loses focus, and says so next to the label.
 */
export function ReviewNote({ date, initialNote }: ReviewNoteProps) {
  const saveNote = useSaveReviewNote(date);
  const [text, setText] = useState(initialNote ?? '');
  const [state, setState] = useState<SaveState>('idle');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** The text waiting to be saved, or null when everything typed has been sent. */
  const unsaved = useRef<string | null>(null);

  function flush() {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const value = unsaved.current;
    if (value === null) return;
    unsaved.current = null;

    saveNote.mutate(value, {
      // "Saved" only when nothing newer has been typed meanwhile.
      onSuccess: () => setState(unsaved.current === null ? 'saved' : 'pending'),
      onError: () => {
        // Keep the text for the retry.
        unsaved.current ??= value;
        setState('error');
      },
    });
  }

  function handleChange(value: string) {
    setText(value);
    setState('pending');
    unsaved.current = value;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(flush, AUTOSAVE_DELAY);
  }

  return (
    <section aria-labelledby="review-note-heading" className="flex flex-col gap-2">
      <div className="flex items-baseline gap-3">
        <h2 id="review-note-heading" className="text-sm font-semibold">
          <label htmlFor="review-note">Note</label>
        </h2>
        <span
          role="status"
          className={'text-xs ' + (state === 'error' ? 'text-red-600' : 'opacity-70')}
        >
          {STATE_TEXT[state]}
          {state === 'error' && (
            <button type="button" className="ml-2 underline" onClick={flush}>
              Try again
            </button>
          )}
        </span>
      </div>
      <textarea
        id="review-note"
        value={text}
        onChange={(event) => handleChange(event.target.value)}
        // Leaving the field (for example to open another day) saves at once.
        onBlur={flush}
        rows={6}
        maxLength={REVIEW_NOTE_MAX_LENGTH}
        placeholder="How did the day go?"
        className="w-full rounded-md border border-foreground/20 bg-transparent px-3 py-2 text-sm outline-none focus:border-foreground/60"
      />
    </section>
  );
}
