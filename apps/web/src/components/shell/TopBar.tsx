import { Suspense } from 'react';
import { LogoutButton } from '@/components/auth/LogoutButton';
import { SearchBox } from '@/components/search/SearchBox';
import { QuickAddButton } from '@/components/tasks/QuickAddButton';
import { TimerWidget } from '@/components/timer/TimerWidget';
import { MenuButton } from './MenuButton';
import { ThemeToggle } from './ThemeToggle';
import { UserEmail } from './UserEmail';

export function TopBar() {
  return (
    <header className="flex h-14 shrink-0 items-center justify-end gap-2 border-b border-foreground/10 px-3 md:gap-3 md:px-4">
      <MenuButton />
      <TimerWidget />
      <QuickAddButton />
      {/* Reads the search text from the URL, which needs a Suspense boundary. */}
      <Suspense fallback={null}>
        <SearchBox />
      </Suspense>
      <div className="hidden min-w-0 lg:flex">
        <UserEmail />
      </div>
      <ThemeToggle />
      <LogoutButton />
    </header>
  );
}
