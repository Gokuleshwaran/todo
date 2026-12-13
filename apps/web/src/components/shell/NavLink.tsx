'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { NavItem } from './navItems';

export function NavLink({ href, label }: NavItem) {
  const pathname = usePathname();
  const active = pathname === href || pathname.startsWith(`${href}/`);

  return (
    <Link
      href={href}
      aria-current={active ? 'page' : undefined}
      className={
        'rounded-md px-3 py-1.5 text-sm hover:bg-foreground/5 ' +
        (active ? 'bg-foreground/10 font-medium' : 'opacity-80')
      }
    >
      {label}
    </Link>
  );
}
