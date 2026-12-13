'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import { TaskListView } from '@/components/tasks/TaskListView';
import { useToast } from '@/components/ui/ToastProvider';
import { useProjects, useUpdateProject } from '@/hooks/useProjects';
import { DeleteProjectDialog } from './DeleteProjectDialog';
import { ProjectFormDialog } from './ProjectFormDialog';

const actionClass = 'rounded-md border border-foreground/20 px-2.5 py-1 text-sm';

/** The page of one project: its open tasks, an add-task input and the project actions. */
export function ProjectView() {
  const { id } = useParams<{ id: string }>();
  const projects = useProjects();
  const updateProject = useUpdateProject();
  const toast = useToast();
  const [dialog, setDialog] = useState<'edit' | 'delete' | null>(null);

  if (projects.isPending) {
    return (
      <p role="status" className="text-sm opacity-70">
        Loading project…
      </p>
    );
  }

  if (projects.isError) {
    return (
      <div role="alert" className="flex items-center gap-3 text-sm text-red-600">
        <span>Could not load the project.</span>
        <button type="button" className="underline" onClick={() => void projects.refetch()}>
          Try again
        </button>
      </div>
    );
  }

  const project = projects.data.find((candidate) => candidate.id === id);
  if (!project) {
    return (
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">Project not found</h1>
        <p className="text-sm opacity-70">It may have been deleted.</p>
      </div>
    );
  }

  function setArchived(archived: boolean) {
    if (!project) return;
    updateProject.mutate(
      { id: project.id, patch: { archived } },
      {
        onSuccess: () =>
          toast({
            message: archived ? `Archived “${project.name}”.` : `Restored “${project.name}”.`,
            action: archived ? { label: 'Undo', onClick: () => setArchived(false) } : undefined,
          }),
        onError: () => toast({ tone: 'error', message: 'Could not change the project.' }),
      },
    );
  }

  return (
    <>
      <TaskListView
        title={project.name}
        titleColor={project.color}
        view="project"
        projectId={project.id}
        emptyMessage="No open tasks in this project. Add one above."
        notice={
          project.archived ? 'This project is archived and hidden from the sidebar.' : undefined
        }
        actions={
          <>
            <button type="button" className={actionClass} onClick={() => setDialog('edit')}>
              Edit
            </button>
            <button
              type="button"
              className={actionClass}
              onClick={() => setArchived(!project.archived)}
            >
              {project.archived ? 'Unarchive' : 'Archive'}
            </button>
            <button
              type="button"
              className={`${actionClass} border-red-500/50 text-red-600`}
              onClick={() => setDialog('delete')}
            >
              Delete
            </button>
          </>
        }
      />
      {dialog === 'edit' && <ProjectFormDialog project={project} onClose={() => setDialog(null)} />}
      {dialog === 'delete' && (
        <DeleteProjectDialog project={project} onClose={() => setDialog(null)} />
      )}
    </>
  );
}
