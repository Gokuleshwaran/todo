import type { Metadata } from 'next';
import { PlaceholderPage } from '@/components/shell/PlaceholderPage';

export const metadata: Metadata = {
  title: 'My Day · Daily Work Todo',
};

export default function MyDayPage() {
  return (
    <PlaceholderPage title="My Day" description="The tasks you pick for today will appear here." />
  );
}
