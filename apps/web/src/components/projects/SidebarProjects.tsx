'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useProjects } from '@/hooks/useProjects';
import { ProjectFormDialog } from './ProjectFormDialog';

/** The "Projects" section of the sidebar: active projects with colour and open-task count. */
export function SidebarProjects() {
  const pathname = usePathname();
  const projects = useProjects();
  const [creating, setCreating] = useState(false);

  const active = projects.data?.filter((project) => !project.archived) ?? [];

  return (
    <section aria-labelledby="sidebar-projects" className="flex min-h-0 flex-col gap-1">
      <div className="flex items-center justify-between px-3">
        <h2
          id="sidebar-projects"
          className="text-xs font-medium uppercase tracking-wide opacity-60"
        >
          Projects
        </h2>
        <button
          type="button"
          onClick={() => setCreating(true)}
          aria-label="New project"
          className="flex h-6 w-6 items-center justify-center rounded hover:bg-foreground/10"
        >
          <span aria-hidden="true">+</span>
        </button>
      </div>

      {projects.isPending && (
        <p role="status" className="px-3 text-sm opacity-60">
          Loading projects…
        </p>
      )}
      {projects.isError && (
        <p role="alert" className="px-3 text-sm text-red-600">
          Could not load projects.{' '}
          <button type="button" className="underline" onClick={() => void projects.refetch()}>
            Try again
          </button>
        </p>
      )}
      {projects.isSuccess && active.length === 0 && (
        <p className="px-3 text-sm opacity-60">No projects yet.</p>
      )}

      {active.length > 0 && (
        <ul className="flex flex-col gap-0.5 overflow-y-auto">
          {active.map((project) => {
            const href = `/projects/${project.id}`;
            const current = pathname === href;
            return (
              <li key={project.id}>
                <Link
                  href={href}
                  aria-current={current ? 'page' : undefined}
                  className={
                    'flex items-center gap-2 rounded-md px-3 py-1.5 text-sm hover:bg-foreground/5 ' +
                    (current ? 'bg-foreground/10 font-medium' : 'opacity-80')
                  }
                >
                  <span
                    aria-hidden="true"
                    style={{ backgroundColor: project.color }}
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                  />
                  <span className="min-w-0 flex-1 truncate">{project.name}</span>
                  {project.open_task_count > 0 && (
                    <span className="text-xs opacity-60">
                      {project.open_task_count}
                      <span className="sr-only"> open tasks</span>
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {creating && <ProjectFormDialog onClose={() => setCreating(false)} />}
    </section>
  );
}
