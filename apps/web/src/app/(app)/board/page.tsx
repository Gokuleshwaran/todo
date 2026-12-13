import type { Metadata } from 'next';
import { PlaceholderPage } from '@/components/shell/PlaceholderPage';

export const metadata: Metadata = {
  title: 'Board · Daily Work Todo',
};

export default function BoardPage() {
  return <PlaceholderPage title="Board" description="Your kanban board will appear here." />;
}
