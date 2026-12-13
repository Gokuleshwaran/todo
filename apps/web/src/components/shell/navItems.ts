export interface NavItem {
  href: string;
  label: string;
  /** Shows the number of open tasks of that view next to the label. */
  count?: 'inbox' | 'today';
}

export const NAV_ITEMS: NavItem[] = [
  { href: '/my-day', label: 'My Day' },
  { href: '/today', label: 'Today', count: 'today' },
  { href: '/upcoming', label: 'Upcoming' },
  { href: '/inbox', label: 'Inbox', count: 'inbox' },
  { href: '/board', label: 'Board' },
  { href: '/calendar', label: 'Calendar' },
  { href: '/completed', label: 'Completed' },
  { href: '/review', label: 'Review' },
  { href: '/dashboard', label: 'Dashboard' },
];
