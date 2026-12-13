import type { Metadata } from 'next';
import { PlaceholderPage } from '@/components/shell/PlaceholderPage';

export const metadata: Metadata = {
  title: 'Upcoming · Daily Work Todo',
};

export default function UpcomingPage() {
  return (
    <PlaceholderPage
      title="Upcoming"
      description="Tasks due in the next 7 days will appear here."
    />
  );
}
