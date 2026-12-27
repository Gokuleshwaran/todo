import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { SaveSettingsInput, Settings } from '@todo/shared';
import { apiFetch } from '@/lib/api';

const settingsKey = ['settings'] as const;

/** The user's saved settings (the daily task goal). */
export function useSettings() {
  return useQuery({
    queryKey: settingsKey,
    queryFn: () => apiFetch<Settings>('/settings'),
  });
}

/** Saves the settings; the new values show at once and are rolled back if the save fails. */
export function useSaveSettings() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: SaveSettingsInput) =>
      apiFetch<Settings>('/settings', { method: 'PUT', body: input }),
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: settingsKey });
      const previous = queryClient.getQueryData<Settings>(settingsKey);
      queryClient.setQueryData<Settings>(settingsKey, input);
      return { previous };
    },
    onError: (_error, _input, context) => {
      queryClient.setQueryData(settingsKey, context?.previous);
    },
    onSuccess: (saved) => queryClient.setQueryData<Settings>(settingsKey, saved),
    onSettled: () => queryClient.invalidateQueries({ queryKey: settingsKey }),
  });
}
