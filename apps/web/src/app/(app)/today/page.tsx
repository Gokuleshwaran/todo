import type { Metadata } from 'next';
import { PlaceholderPage } from '@/components/shell/PlaceholderPage';

export const metadata: Metadata = {
  title: 'Today · Daily Work Todo',
};

export default function TodayPage() {
  return <PlaceholderPage title="Today" description="Your tasks for today will appear here." />;
}
