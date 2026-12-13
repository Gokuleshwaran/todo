import type { Metadata } from 'next';
import { TaskListView } from '@/components/tasks/TaskListView';

export const metadata: Metadata = {
  title: 'Today · Daily Work Todo',
};

export default function TodayPage() {
  return (
    <TaskListView title="Today" view="today" emptyMessage="Nothing due today. Add a task above." />
  );
}
