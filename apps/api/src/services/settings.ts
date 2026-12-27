import type { SupabaseClient } from '@supabase/supabase-js';
import type { SaveSettingsInput, Settings } from '@todo/shared';
import { toHttpError } from '../lib/dbError';

const TABLE = 'user_settings';
const COLUMNS = 'id, daily_task_goal';

interface SettingsRow extends Settings {
  id: string;
}

/** The caller's settings row; RLS leaves no other row to find. */
async function findRow(db: SupabaseClient): Promise<SettingsRow | null> {
  const { data, error } = await db.from(TABLE).select(COLUMNS).maybeSingle();
  if (error) throw toHttpError(error);
  return (data as SettingsRow | null) ?? null;
}

/** The user's settings; the defaults until they save for the first time. */
export async function getSettings(db: SupabaseClient): Promise<Settings> {
  const row = await findRow(db);
  return { daily_task_goal: row?.daily_task_goal ?? null };
}

/** Saves the user's settings: one row per user, created on the first save. */
export async function saveSettings(
  db: SupabaseClient,
  input: SaveSettingsInput,
): Promise<Settings> {
  const existing = await findRow(db);
  const values = { daily_task_goal: input.daily_task_goal };

  const { data, error } = existing
    ? await db.from(TABLE).update(values).eq('id', existing.id).select(COLUMNS).single()
    : await db.from(TABLE).insert(values).select(COLUMNS).single();
  if (error) throw toHttpError(error);

  return { daily_task_goal: (data as SettingsRow).daily_task_goal };
}
