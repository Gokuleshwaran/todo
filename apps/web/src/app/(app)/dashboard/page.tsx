import type { Metadata } from 'next';
import { PlaceholderPage } from '@/components/shell/PlaceholderPage';

export const metadata: Metadata = {
  title: 'Dashboard · Daily Work Todo',
};

export default function DashboardPage() {
  return <PlaceholderPage title="Dashboard" description="Your stats will appear here." />;
}
