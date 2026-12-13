import type { Metadata } from 'next';
import { MyDayView } from '@/components/my-day/MyDayView';

export const metadata: Metadata = {
  title: 'My Day · Daily Work Todo',
};

export default function MyDayPage() {
  return <MyDayView />;
}
