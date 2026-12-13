import type { Metadata } from 'next';
import { PlaceholderPage } from '@/components/shell/PlaceholderPage';

export const metadata: Metadata = {
  title: 'Inbox · Daily Work Todo',
};

export default function InboxPage() {
  return <PlaceholderPage title="Inbox" description="Tasks without a project will appear here." />;
}
