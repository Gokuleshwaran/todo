import type { Metadata } from 'next';
import { PlaceholderPage } from '@/components/shell/PlaceholderPage';

export const metadata: Metadata = {
  title: 'Review · Daily Work Todo',
};

export default function ReviewPage() {
  return <PlaceholderPage title="Review" description="Your end-of-day review will appear here." />;
}
