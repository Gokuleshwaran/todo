export interface NavItem {
  href: string;
  label: string;
}

export const NAV_ITEMS: NavItem[] = [
  { href: '/my-day', label: 'My Day' },
  { href: '/today', label: 'Today' },
  { href: '/upcoming', label: 'Upcoming' },
  { href: '/inbox', label: 'Inbox' },
  { href: '/board', label: 'Board' },
  { href: '/calendar', label: 'Calendar' },
  { href: '/completed', label: 'Completed' },
  { href: '/review', label: 'Review' },
  { href: '/dashboard', label: 'Dashboard' },
];
