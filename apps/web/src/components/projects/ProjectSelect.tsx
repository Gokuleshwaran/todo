'use client';

import { useProjects } from '@/hooks/useProjects';

interface ProjectSelectProps {
  id: string;
  /** A project id, or '' for the Inbox. */
  value: string;
  onChange: (projectId: string) => void;
  className?: string;
}

/** Picks a project for a task; the empty choice is the Inbox. */
export function ProjectSelect({ id, value, onChange, className }: ProjectSelectProps) {
  const projects = useProjects();
  // Archived projects are not offered, except the one the task is already in.
  const options =
    projects.data?.filter((project) => !project.archived || project.id === value) ?? [];

  return (
    <select
      id={id}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      disabled={projects.isPending}
      className={className}
    >
      <option value="">Inbox (no project)</option>
      {options.map((project) => (
        <option key={project.id} value={project.id}>
          {project.name}
        </option>
      ))}
    </select>
  );
}
