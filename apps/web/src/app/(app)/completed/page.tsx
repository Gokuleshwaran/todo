import type { Metadata } from 'next';
import { PlaceholderPage } from '@/components/shell/PlaceholderPage';

export const metadata: Metadata = {
  title: 'Completed · Daily Work Todo',
};

export default function CompletedPage() {
  return <PlaceholderPage title="Completed" description="Finished tasks will appear here." />;
}
