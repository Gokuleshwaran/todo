import type { Metadata } from 'next';
import { PlaceholderPage } from '@/components/shell/PlaceholderPage';

export const metadata: Metadata = {
  title: 'Calendar · Daily Work Todo',
};

export default function CalendarPage() {
  return <PlaceholderPage title="Calendar" description="Your calendar will appear here." />;
}
