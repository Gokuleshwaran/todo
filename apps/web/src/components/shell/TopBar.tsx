import { LogoutButton } from '@/components/auth/LogoutButton';
import { QuickAddButton } from '@/components/tasks/QuickAddButton';
import { UserEmail } from './UserEmail';

export function TopBar() {
  return (
    <header className="flex h-14 shrink-0 items-center justify-end gap-3 border-b border-foreground/10 px-4">
      <QuickAddButton />
      <UserEmail />
      <LogoutButton />
    </header>
  );
}
