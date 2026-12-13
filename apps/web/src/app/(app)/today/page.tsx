import type { Metadata } from 'next';
import { TodayView } from '@/components/tasks/TodayView';

export const metadata: Metadata = {
  title: 'Today · Daily Work Todo',
};

export default function TodayPage() {
  return <TodayView />;
}
