import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  CreateProjectInput,
  Project,
  ProjectWithCount,
  UpdateProjectInput,
} from '@todo/shared';
import { apiFetch } from '@/lib/api';

export const projectKeys = {
  all: ['projects'] as const,
};

/** Every project of the user, archived ones included; callers filter as they need. */
export function useProjects() {
  return useQuery({
    queryKey: projectKeys.all,
    queryFn: () => apiFetch<ProjectWithCount[]>('/projects?include_archived=true'),
  });
}

export function useCreateProject() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateProjectInput) =>
      apiFetch<Project>('/projects', { method: 'POST', body: input }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: projectKeys.all }),
  });
}

/** Renames, recolours or archives a project. The sidebar changes at once and is restored on failure. */
export function useUpdateProject() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: UpdateProjectInput }) =>
      apiFetch<Project>(`/projects/${id}`, { method: 'PATCH', body: patch }),
    onMutate: async ({ id, patch }) => {
      await queryClient.cancelQueries({ queryKey: projectKeys.all });
      const previous = queryClient.getQueryData<ProjectWithCount[]>(projectKeys.all);
      queryClient.setQueryData<ProjectWithCount[]>(projectKeys.all, (current) =>
        current?.map((project) => (project.id === id ? { ...project, ...patch } : project)),
      );
      return { previous };
    },
    onError: (_error, _variables, context) => {
      if (context) queryClient.setQueryData(projectKeys.all, context.previous);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: projectKeys.all }),
  });
}

/** Deletes a project; its tasks move to the Inbox, so task lists are refreshed too. */
export function useDeleteProject() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => apiFetch<void>(`/projects/${id}`, { method: 'DELETE' }),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: projectKeys.all });
      const previous = queryClient.getQueryData<ProjectWithCount[]>(projectKeys.all);
      queryClient.setQueryData<ProjectWithCount[]>(projectKeys.all, (current) =>
        current?.filter((project) => project.id !== id),
      );
      return { previous };
    },
    onError: (_error, _id, context) => {
      if (context) queryClient.setQueryData(projectKeys.all, context.previous);
    },
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: projectKeys.all }),
        queryClient.invalidateQueries({ queryKey: ['tasks'] }),
      ]),
  });
}
