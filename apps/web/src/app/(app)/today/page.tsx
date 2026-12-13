import type { Metadata } from 'next';
import { LogoutButton } from '@/components/auth/LogoutButton';

export const metadata: Metadata = {
  title: 'Today · Daily Work Todo',
};

// Placeholder so sign-up has somewhere to land. The real view is TODO-27;
// route protection and the app shell are TODO-17.
export default function TodayPage() {
  return (
    <main className="flex flex-1 flex-col gap-2 p-8">
      <h1 className="text-2xl font-semibold tracking-tight">Today</h1>
      <p className="text-sm opacity-70">Your tasks for today will appear here.</p>
      <div>
        <LogoutButton />
      </div>
    </main>
  );
}
