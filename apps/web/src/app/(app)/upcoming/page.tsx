import type { Metadata } from 'next';
import { UpcomingView } from '@/components/tasks/UpcomingView';

export const metadata: Metadata = {
  title: 'Upcoming · Daily Work Todo',
};

export default function UpcomingPage() {
  return <UpcomingView />;
}
