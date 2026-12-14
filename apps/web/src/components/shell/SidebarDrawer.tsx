'use client';

import { useEffect, type MouseEvent, type ReactNode } from 'react';
import { SIDEBAR_ID } from './MenuButton';
import { useNavDrawer } from './NavDrawerProvider';

/**
 * The sidebar's frame. From the `md` width up it is a fixed column; below it
 * slides in over the page when the menu button opens it.
 */
export function SidebarDrawer({ children }: { children: ReactNode }) {
  const { open, setOpen } = useNavDrawer();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      // A dialog opened from the sidebar handles Escape itself.
      if (event.key === 'Escape' && !document.querySelector('dialog[open]')) setOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, setOpen]);

  // Going to another page closes the drawer.
  function handleClick(event: MouseEvent<HTMLElement>) {
    if ((event.target as HTMLElement).closest('a')) setOpen(false);
  }

  return (
    <>
      {open && (
        <div
          aria-hidden="true"
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-30 bg-black/40 md:hidden"
        />
      )}
      <aside
        id={SIDEBAR_ID}
        onClick={handleClick}
        className={
          'flex w-64 shrink-0 flex-col gap-6 overflow-y-auto border-r border-foreground/10 bg-background p-4 ' +
          'max-md:fixed max-md:inset-y-0 max-md:left-0 max-md:z-40 max-md:transition-[translate,visibility] max-md:duration-200 ' +
          'md:w-56 ' +
          // Hidden, not only moved away, so its links cannot be tabbed to while closed.
          (open ? 'max-md:translate-x-0' : 'max-md:invisible max-md:-translate-x-full')
        }
      >
        {children}
      </aside>
    </>
  );
}
