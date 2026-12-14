'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { withParam } from '@/lib/searchFilters';

const DEBOUNCE_MS = 300;
/** Fired by the search page's "Clear filters" so the box empties too. */
export const CLEAR_SEARCH_EVENT = 'todo:clear-search';

/** Top-bar search. Typing opens the search page; the text is kept in the URL as `q`. */
export function SearchBox() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [value, setValue] = useState(() => searchParams.get('q') ?? '');
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    const clear = () => setValue('');
    window.addEventListener(CLEAR_SEARCH_EVENT, clear);
    return () => {
      window.removeEventListener(CLEAR_SEARCH_EVENT, clear);
      window.clearTimeout(timer.current);
    };
  }, []);

  function handleChange(next: string) {
    setValue(next);

    // Wait until typing pauses before changing the URL (and so before searching).
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      const onSearchPage = window.location.pathname === '/search';
      if (!next.trim() && !onSearchPage) return;
      // Other filters already in the URL are kept.
      const current = onSearchPage ? window.location.search : '';
      router.replace(withParam(current, 'q', next.trim()));
    }, DEBOUNCE_MS);
  }

  return (
    <div className="mr-auto w-full min-w-0 max-sm:order-last max-sm:basis-full sm:max-w-xs">
      <label htmlFor="task-search" className="sr-only">
        Search tasks
      </label>
      <input
        id="task-search"
        type="search"
        value={value}
        onChange={(event) => handleChange(event.target.value)}
        placeholder="Search tasks"
        autoComplete="off"
        maxLength={200}
        className="w-full rounded-md border border-foreground/20 bg-transparent px-3 py-1.5 text-sm outline-none focus:border-foreground/60"
      />
    </div>
  );
}
