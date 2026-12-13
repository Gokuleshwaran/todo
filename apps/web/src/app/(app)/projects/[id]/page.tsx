import { Suspense } from 'react';
import type { Metadata } from 'next';
import { ProjectView } from '@/components/projects/ProjectView';

export const metadata: Metadata = {
  title: 'Project · Daily Work Todo',
};

export default function ProjectPage() {
  return (
    // ProjectView reads the project id from the URL, which needs a Suspense boundary.
    <Suspense
      fallback={
        <p role="status" className="text-sm opacity-70">
          Loading project…
        </p>
      }
    >
      <ProjectView />
    </Suspense>
  );
}
