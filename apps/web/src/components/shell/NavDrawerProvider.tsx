'use client';

import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

interface NavDrawer {
  /** Whether the sidebar is shown on a small screen; wide screens always show it. */
  open: boolean;
  setOpen: (open: boolean) => void;
}

const NavDrawerContext = createContext<NavDrawer | null>(null);

/** Shares the small-screen sidebar state between the menu button and the sidebar. */
export function NavDrawerProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const value = useMemo(() => ({ open, setOpen }), [open]);
  return <NavDrawerContext.Provider value={value}>{children}</NavDrawerContext.Provider>;
}

export function useNavDrawer(): NavDrawer {
  const drawer = useContext(NavDrawerContext);
  if (!drawer) throw new Error('useNavDrawer needs a NavDrawerProvider');
  return drawer;
}
