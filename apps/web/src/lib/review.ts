import type { ProjectWithCount, Task } from '@todo/shared';

export interface ProjectGroup {
  /** null for the Inbox. */
  projectId: string | null;
  name: string;
  color: string | null;
  tasks: Task[];
}

/** Tasks grouped by project, projects by name with the Inbox last. */
export function groupByProject(tasks: Task[], projects: ProjectWithCount[]): ProjectGroup[] {
  const known = new Map(projects.map((project) => [project.id, project]));
  const groups = new Map<string | null, ProjectGroup>();

  for (const task of tasks) {
    const project = task.project_id ? known.get(task.project_id) : undefined;
    // A task whose project is unknown (still loading) is listed with the Inbox.
    const projectId = project?.id ?? null;
    const group = groups.get(projectId) ?? {
      projectId,
      name: project?.name ?? 'Inbox',
      color: project?.color ?? null,
      tasks: [],
    };
    group.tasks.push(task);
    groups.set(projectId, group);
  }

  return [...groups.values()].sort((a, b) => {
    if (a.projectId === null) return 1;
    if (b.projectId === null) return -1;
    return a.name.localeCompare(b.name);
  });
}
