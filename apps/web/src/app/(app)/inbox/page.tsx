import type { Metadata } from 'next';
import { TaskListView } from '@/components/tasks/TaskListView';

export const metadata: Metadata = {
  title: 'Inbox · Daily Work Todo',
};

export default function InboxPage() {
  return (
    <TaskListView
      title="Inbox"
      view="inbox"
      emptyMessage="Your inbox is empty. Add a task above."
    />
  );
}
