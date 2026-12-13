'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import type { ProjectWithCount } from '@todo/shared';
import { useToast } from '@/components/ui/ToastProvider';
import { useDeleteProject } from '@/hooks/useProjects';

interface DeleteProjectDialogProps {
  project: ProjectWithCount;
  onClose: () => void;
}

/** Asks before deleting a project and says what happens to its tasks. */
export function DeleteProjectDialog({ project, onClose }: DeleteProjectDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const deleteProject = useDeleteProject();
  const toast = useToast();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  function close() {
    dialogRef.current?.close();
  }

  function handleDelete() {
    deleteProject.mutate(project.id, {
      onSuccess: () => toast({ message: `Deleted “${project.name}”. Its tasks are in the Inbox.` }),
      onError: () => toast({ tone: 'error', message: `Could not delete “${project.name}”.` }),
    });
    close();
    router.push('/inbox');
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby="delete-project-title"
      aria-describedby="delete-project-description"
      className="m-auto w-full max-w-sm rounded-lg border border-foreground/20 bg-background p-6 text-foreground backdrop:bg-black/40"
    >
      <div className="flex flex-col gap-4">
        <h2 id="delete-project-title" className="text-lg font-semibold">
          Delete this project?
        </h2>
        <p id="delete-project-description" className="text-sm">
          <span className="font-medium break-words">“{project.name}”</span> will be deleted. Its
          tasks are kept and move to the Inbox. This cannot be undone.
        </p>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            autoFocus
            onClick={close}
            className="rounded-md border border-foreground/20 px-3 py-2 text-sm"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDelete}
            className="rounded-md bg-red-600 px-3 py-2 text-sm font-medium text-white"
          >
            Delete
          </button>
        </div>
      </div>
    </dialog>
  );
}
