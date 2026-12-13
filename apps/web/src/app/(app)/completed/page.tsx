import type { Metadata } from 'next';
import { CompletedView } from '@/components/tasks/CompletedView';

export const metadata: Metadata = {
  title: 'Completed · Daily Work Todo',
};

export default function CompletedPage() {
  return <CompletedView />;
}
