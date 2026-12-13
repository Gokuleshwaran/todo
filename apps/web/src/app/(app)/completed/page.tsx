import type { Metadata } from 'next';
import { TaskListView } from '@/components/tasks/TaskListView';

export const metadata: Metadata = {
  title: 'Completed · Daily Work Todo',
};

export default function CompletedPage() {
  return (
    <TaskListView
      title="Completed"
      view="completed"
      emptyMessage="No completed tasks yet. Untick a task here to reopen it."
    />
  );
}
