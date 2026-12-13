import { Suspense } from 'react';
import type { Metadata } from 'next';
import { SearchView } from '@/components/search/SearchView';

export const metadata: Metadata = {
  title: 'Search · Daily Work Todo',
};

export default function SearchPage() {
  return (
    // SearchView reads its filters from the URL, which needs a Suspense boundary.
    <Suspense
      fallback={
        <p role="status" className="text-sm opacity-70">
          Loading search…
        </p>
      }
    >
      <SearchView />
    </Suspense>
  );
}
