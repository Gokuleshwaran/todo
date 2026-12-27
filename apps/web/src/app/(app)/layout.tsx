import { ReminderWatcher } from '@/components/reminders/ReminderWatcher';
import { ConnectionBanner } from '@/components/shell/ConnectionBanner';
import { NavDrawerProvider } from '@/components/shell/NavDrawerProvider';
import { OverdueTitle } from '@/components/shell/OverdueTitle';
import { Shortcuts } from '@/components/shell/Shortcuts';
import { Sidebar } from '@/components/shell/Sidebar';
import { TopBar } from '@/components/shell/TopBar';
import { TaskOpenerProvider } from '@/components/tasks/TaskOpenerProvider';

export default function AppLayout({ children }: LayoutProps<'/'>) {
  return (
    <TaskOpenerProvider>
      <ReminderWatcher />
      <OverdueTitle />
      <Shortcuts />
      <NavDrawerProvider>
        <div className="flex min-h-screen flex-1">
          <Sidebar />
          <div className="flex min-w-0 flex-1 flex-col">
            <TopBar />
            <ConnectionBanner />
            <main className="flex-1 p-4 md:p-6">{children}</main>
          </div>
        </div>
      </NavDrawerProvider>
    </TaskOpenerProvider>
  );
}
