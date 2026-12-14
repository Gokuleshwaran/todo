'use client';

import { useNavDrawer } from './NavDrawerProvider';

export const SIDEBAR_ID = 'app-sidebar';

/** Top-bar button that opens the sidebar on a small screen. */
export function MenuButton() {
  const { open, setOpen } = useNavDrawer();

  return (
    <button
      type="button"
      onClick={() => setOpen(!open)}
      aria-label="Menu"
      aria-expanded={open}
      aria-controls={SIDEBAR_ID}
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-foreground/20 hover:bg-foreground/5 max-sm:mr-auto md:hidden"
    >
      <svg aria-hidden="true" viewBox="0 0 16 16" className="h-4 w-4" fill="none">
        <path
          d="M2 4h12M2 8h12M2 12h12"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    </button>
  );
}
