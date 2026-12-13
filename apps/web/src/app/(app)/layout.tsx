import { ReminderWatcher } from '@/components/reminders/ReminderWatcher';
import { OverdueTitle } from '@/components/shell/OverdueTitle';
import { Sidebar } from '@/components/shell/Sidebar';
import { TopBar } from '@/components/shell/TopBar';
import { TaskOpenerProvider } from '@/components/tasks/TaskOpenerProvider';

export default function AppLayout({ children }: LayoutProps<'/'>) {
  return (
    <TaskOpenerProvider>
      <ReminderWatcher />
      <OverdueTitle />
      <div className="flex min-h-screen flex-1">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <TopBar />
          <main className="flex-1 p-6">{children}</main>
        </div>
      </div>
    </TaskOpenerProvider>
  );
}
