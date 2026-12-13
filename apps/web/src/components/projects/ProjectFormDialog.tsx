'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import {
  createProjectSchema,
  PROJECT_COLORS,
  PROJECT_NAME_MAX_LENGTH,
  type Project,
} from '@todo/shared';
import { useToast } from '@/components/ui/ToastProvider';
import { useCreateProject, useUpdateProject } from '@/hooks/useProjects';
import { ColorPicker } from './ColorPicker';

interface ProjectFormDialogProps {
  /** The project to edit; leave out to create a new one. */
  project?: Project;
  onClose: () => void;
}

/** Create or edit a project: its name and a colour from the palette. */
export function ProjectFormDialog({ project, onClose }: ProjectFormDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const createProject = useCreateProject();
  const updateProject = useUpdateProject();
  const toast = useToast();

  const [name, setName] = useState(project?.name ?? '');
  const [color, setColor] = useState<string>(project?.color ?? PROJECT_COLORS[0]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  function close() {
    dialogRef.current?.close();
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const parsed = createProjectSchema.safeParse({ name, color });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Check the fields and try again.');
      return;
    }

    if (project) {
      updateProject.mutate(
        { id: project.id, patch: parsed.data },
        {
          onError: () =>
            toast({
              tone: 'error',
              message: 'Could not save the project. Your changes were undone.',
            }),
        },
      );
    } else {
      createProject.mutate(parsed.data, {
        onSuccess: (created) => router.push(`/projects/${created.id}`),
        onError: () =>
          toast({
            tone: 'error',
            message: `Could not create “${parsed.data.name}”. Please try again.`,
          }),
      });
    }
    close();
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby="project-dialog-title"
      className="m-auto w-full max-w-sm rounded-lg border border-foreground/20 bg-background p-0 text-foreground backdrop:bg-black/40"
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4 p-6">
        <h2 id="project-dialog-title" className="text-lg font-semibold">
          {project ? 'Edit project' : 'New project'}
        </h2>

        <div className="flex flex-col gap-1">
          <label htmlFor="project-name" className="text-sm font-medium">
            Name
          </label>
          <input
            id="project-name"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              if (error) setError(null);
            }}
            maxLength={PROJECT_NAME_MAX_LENGTH}
            autoFocus
            autoComplete="off"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? 'project-name-error' : undefined}
            className="w-full rounded-md border border-foreground/20 bg-transparent px-3 py-2 text-sm outline-none focus:border-foreground/60"
          />
          {error && (
            <p id="project-name-error" role="alert" className="text-sm text-red-600">
              {error}
            </p>
          )}
        </div>

        <ColorPicker name="project-color" value={color} onChange={setColor} />

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={close}
            className="rounded-md border border-foreground/20 px-3 py-2 text-sm"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-md bg-foreground px-3 py-2 text-sm font-medium text-background"
          >
            {project ? 'Save' : 'Create'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
