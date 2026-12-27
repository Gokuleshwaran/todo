'use client';

import { useShortcuts } from '@/hooks/useShortcuts';
import { ShortcutHelpDialog } from './ShortcutHelpDialog';

/** Registers the app's keyboard shortcuts and shows their help dialog. */
export function Shortcuts() {
  const { helpOpen, closeHelp } = useShortcuts();
  return helpOpen ? <ShortcutHelpDialog onClose={closeHelp} /> : null;
}
