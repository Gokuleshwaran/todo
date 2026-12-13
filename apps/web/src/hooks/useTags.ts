import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CreateTagInput, Tag, UpdateTagInput } from '@todo/shared';
import { apiFetch } from '@/lib/api';

export const tagKeys = {
  all: ['tags'] as const,
};

export function useTags() {
  return useQuery({
    queryKey: tagKeys.all,
    queryFn: () => apiFetch<Tag[]>('/tags'),
  });
}

export function useCreateTag() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateTagInput) => apiFetch<Tag>('/tags', { method: 'POST', body: input }),
    onSuccess: (created) => {
      // Add it right away so a picker can select it without waiting for the refetch.
      queryClient.setQueryData<Tag[]>(tagKeys.all, (current) =>
        current && !current.some((tag) => tag.id === created.id) ? [...current, created] : current,
      );
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: tagKeys.all }),
  });
}

/** Renames or recolours a tag; chips change at once and are restored if the save fails. */
export function useUpdateTag() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: UpdateTagInput }) =>
      apiFetch<Tag>(`/tags/${id}`, { method: 'PATCH', body: patch }),
    onMutate: async ({ id, patch }) => {
      await queryClient.cancelQueries({ queryKey: tagKeys.all });
      const previous = queryClient.getQueryData<Tag[]>(tagKeys.all);
      queryClient.setQueryData<Tag[]>(tagKeys.all, (current) =>
        current?.map((tag) => (tag.id === id ? { ...tag, ...patch } : tag)),
      );
      return { previous };
    },
    onError: (_error, _variables, context) => {
      if (context) queryClient.setQueryData(tagKeys.all, context.previous);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: tagKeys.all }),
  });
}

/** Deletes a tag. Tasks keep existing but lose the tag, so task lists are refreshed. */
export function useDeleteTag() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => apiFetch<void>(`/tags/${id}`, { method: 'DELETE' }),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: tagKeys.all });
      const previous = queryClient.getQueryData<Tag[]>(tagKeys.all);
      queryClient.setQueryData<Tag[]>(tagKeys.all, (current) =>
        current?.filter((tag) => tag.id !== id),
      );
      return { previous };
    },
    onError: (_error, _id, context) => {
      if (context) queryClient.setQueryData(tagKeys.all, context.previous);
    },
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: tagKeys.all }),
        queryClient.invalidateQueries({ queryKey: ['tasks'] }),
      ]),
  });
}
