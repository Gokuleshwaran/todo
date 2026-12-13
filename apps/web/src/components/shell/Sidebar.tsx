import { Suspense } from 'react';
import { NavLink } from './NavLink';
import { NAV_ITEMS } from './navItems';

function NavFallback() {
  return (
    <>
      {NAV_ITEMS.map((item) => (
        <span key={item.href} className="rounded-md px-3 py-1.5 text-sm opacity-80">
          {item.label}
        </span>
      ))}
    </>
  );
}

export function Sidebar() {
  return (
    <aside className="flex w-56 shrink-0 flex-col gap-6 border-r border-foreground/10 p-4">
      <p className="px-3 text-sm font-semibold tracking-tight">Daily Work Todo</p>

      <nav aria-label="Main" className="flex flex-col gap-0.5">
        {/* NavLink reads the current path, which needs a Suspense boundary with cacheComponents. */}
        <Suspense fallback={<NavFallback />}>
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.href} {...item} />
          ))}
        </Suspense>
      </nav>

      <section aria-labelledby="sidebar-projects" className="flex flex-col gap-1">
        <h2
          id="sidebar-projects"
          className="px-3 text-xs font-medium uppercase tracking-wide opacity-60"
        >
          Projects
        </h2>
        <p className="px-3 text-sm opacity-60">No projects yet.</p>
      </section>
    </aside>
  );
}
