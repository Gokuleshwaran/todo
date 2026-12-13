import { z } from 'zod';
import { projectColorSchema } from './project';

export const TAG_NAME_MAX_LENGTH = 50;
/** The most tags one task can carry. */
export const TASK_TAGS_MAX = 20;

export const tagSchema = z.object({
  id: z.uuid(),
  user_id: z.uuid(),
  name: z.string(),
  color: z.string(),
  created_at: z.string(),
  updated_at: z.string(),
});

const nameSchema = z
  .string()
  .trim()
  .min(1, 'Name is required')
  .max(TAG_NAME_MAX_LENGTH, `Name must be at most ${TAG_NAME_MAX_LENGTH} characters`);

/** Tags use the same colour palette as projects. */
export const createTagSchema = z.object({
  name: nameSchema,
  color: projectColorSchema.optional(),
});

export const updateTagSchema = z
  .object({
    name: nameSchema.optional(),
    color: projectColorSchema.optional(),
  })
  .refine((value) => Object.values(value).some((field) => field !== undefined), {
    message: 'Provide at least one field to update',
  });

export const tagIdParamsSchema = z.object({
  id: z.uuid('Tag id must be a UUID'),
});

/** The full set of tags for a task; duplicates are dropped. */
export const tagIdsSchema = z
  .array(z.uuid())
  .max(TASK_TAGS_MAX, `A task can have at most ${TASK_TAGS_MAX} tags`)
  .transform((ids) => [...new Set(ids)]);

export type Tag = z.infer<typeof tagSchema>;
export type CreateTagInput = z.input<typeof createTagSchema>;
export type CreateTagData = z.output<typeof createTagSchema>;
export type UpdateTagInput = z.input<typeof updateTagSchema>;
export type UpdateTagData = z.output<typeof updateTagSchema>;
