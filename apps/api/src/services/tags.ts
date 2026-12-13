import type { SupabaseClient } from '@supabase/supabase-js';
import { tagSchema, type CreateTagData, type Tag, type UpdateTagData } from '@todo/shared';
import { toHttpError } from '../lib/dbError';
import { HttpError } from '../lib/httpError';

const TABLE = 'tags';

interface DbErrorLike {
  code?: string;
  message: string;
}

function nameTaken(): HttpError {
  return new HttpError(409, 'tag_name_taken', 'You already have a tag with that name');
}

/** The unique index on lower(name) is the backstop if two requests race. */
function toTagError(error: DbErrorLike): Error {
  return error.code === '23505' ? nameTaken() : toHttpError(error);
}

export async function listTags(db: SupabaseClient): Promise<Tag[]> {
  const { data, error } = await db.from(TABLE).select('*').order('name', { ascending: true });
  if (error) throw toHttpError(error);
  return (data ?? []).map((row) => tagSchema.parse(row));
}

/** Tag names are unique per user, ignoring case. */
async function assertNameFree(db: SupabaseClient, name: string, exceptId?: string): Promise<void> {
  const wanted = name.toLowerCase();
  const taken = (await listTags(db)).some(
    (tag) => tag.id !== exceptId && tag.name.toLowerCase() === wanted,
  );
  if (taken) throw nameTaken();
}

export async function createTag(db: SupabaseClient, input: CreateTagData): Promise<Tag> {
  await assertNameFree(db, input.name);

  const { data, error } = await db.from(TABLE).insert(input).select('*').single();
  if (error) throw toTagError(error);
  return tagSchema.parse(data);
}

async function findTag(db: SupabaseClient, id: string): Promise<Tag> {
  const { data, error } = await db.from(TABLE).select('*').eq('id', id).maybeSingle();
  if (error) throw toHttpError(error);
  if (!data) throw new HttpError(404, 'tag_not_found', 'Tag not found');
  return tagSchema.parse(data);
}

export async function updateTag(
  db: SupabaseClient,
  id: string,
  input: UpdateTagData,
): Promise<Tag> {
  await findTag(db, id);
  if (input.name !== undefined) await assertNameFree(db, input.name, id);

  const { data, error } = await db.from(TABLE).update(input).eq('id', id).select('*').single();
  if (error) throw toTagError(error);
  return tagSchema.parse(data);
}

/** The tag's links to tasks go with it (foreign key cascade); the tasks stay. */
export async function deleteTag(db: SupabaseClient, id: string): Promise<void> {
  await findTag(db, id);

  const { error } = await db.from(TABLE).delete().eq('id', id);
  if (error) throw toHttpError(error);
}
