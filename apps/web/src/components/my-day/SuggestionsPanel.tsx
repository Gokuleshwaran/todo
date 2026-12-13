'use client';

import type { MyDaySuggestion } from '@todo/shared';
import { useToast } from '@/components/ui/ToastProvider';
import { useAddToMyDay } from '@/hooks/useMyDay';
import { suggestionLabel } from '@/lib/myDay';

interface SuggestionsPanelProps {
  suggestions: MyDaySuggestion[];
  today: string;
}

const buttonClass =
  'shrink-0 rounded-md border border-foreground/20 px-2 py-0.5 text-xs hover:bg-foreground/5';

/**
 * Tasks worth adding to today's plan, each with the reason it is offered.
 * The panel is a <details>, so it can be collapsed with the mouse or keyboard.
 */
export function SuggestionsPanel({ suggestions, today }: SuggestionsPanelProps) {
  const addToMyDay = useAddToMyDay(today);
  const toast = useToast();

  function add(ids: string[]) {
    addToMyDay.mutate(ids, {
      onError: () =>
        toast({ tone: 'error', message: 'Could not add to My Day. The suggestions are back.' }),
    });
  }

  return (
    <details open className="rounded-lg border border-foreground/15 p-3">
      <summary className="cursor-pointer text-sm font-semibold">
        Suggestions <span className="font-normal opacity-60">({suggestions.length})</span>
      </summary>
      <div className="mt-3 flex flex-col gap-2">
        <button
          type="button"
          className={`${buttonClass} self-start`}
          onClick={() => add(suggestions.map((suggestion) => suggestion.task.id))}
        >
          Add all
        </button>
        <ul>
          {suggestions.map((suggestion) => (
            <li
              key={suggestion.task.id}
              className="flex items-center gap-3 border-b border-foreground/10 py-1.5 text-sm last:border-b-0"
            >
              <span className="min-w-0 flex-1 break-words">{suggestion.task.title}</span>
              <span
                className={
                  'shrink-0 text-xs ' +
                  (suggestion.reason === 'overdue' ? 'text-red-600' : 'opacity-70')
                }
              >
                {suggestionLabel(suggestion, today)}
              </span>
              <button
                type="button"
                className={buttonClass}
                aria-label={`Add "${suggestion.task.title}" to My Day`}
                onClick={() => add([suggestion.task.id])}
              >
                Add
              </button>
            </li>
          ))}
        </ul>
      </div>
    </details>
  );
}
