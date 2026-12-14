import type { Metadata } from 'next';
import { DashboardView } from '@/components/dashboard/DashboardView';

export const metadata: Metadata = {
  title: 'Dashboard · Daily Work Todo',
};

export default function DashboardPage() {
  return <DashboardView />;
}
