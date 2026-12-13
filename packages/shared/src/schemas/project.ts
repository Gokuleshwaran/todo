import { z } from 'zod';

export const PROJECT_NAME_MAX_LENGTH = 100;

/** The fixed palette a project colour is picked from. The first one is the default. */
export const PROJECT_COLORS = [
  '#64748b',
  '#ef4444',
  '#f97316',
  '#eab308',
  '#22c55e',
  '#14b8a6',
  '#3b82f6',
  '#8b5cf6',
  '#ec4899',
] as const;

export const projectColorSchema = z.enum(PROJECT_COLORS, 'Pick a colour from the palette');

export const projectSchema = z.object({
  id: z.uuid(),
  user_id: z.uuid(),
  name: z.string(),
  color: z.string(),
  position: z.number(),
  archived: z.boolean(),
  created_at: z.string(),
  updated_at: z.string(),
});

/** A project as returned by `GET /projects`, with its number of open top-level tasks. */
export const projectWithCountSchema = projectSchema.extend({
  open_task_count: z.number().int().min(0),
});

const nameSchema = z
  .string()
  .trim()
  .min(1, 'Name is required')
  .max(PROJECT_NAME_MAX_LENGTH, `Name must be at most ${PROJECT_NAME_MAX_LENGTH} characters`);

export const createProjectSchema = z.object({
  name: nameSchema,
  color: projectColorSchema.optional(),
});

export const updateProjectSchema = z
  .object({
    name: nameSchema.optional(),
    color: projectColorSchema.optional(),
    archived: z.boolean().optional(),
  })
  .refine((value) => Object.values(value).some((field) => field !== undefined), {
    message: 'Provide at least one field to update',
  });

export const projectIdParamsSchema = z.object({
  id: z.uuid('Project id must be a UUID'),
});

export const listProjectsQuerySchema = z.object({
  include_archived: z
    .enum(['true', 'false'])
    .default('false')
    .transform((value) => value === 'true'),
});

export type Project = z.infer<typeof projectSchema>;
export type ProjectWithCount = z.infer<typeof projectWithCountSchema>;
export type CreateProjectInput = z.input<typeof createProjectSchema>;
export type CreateProjectData = z.output<typeof createProjectSchema>;
export type UpdateProjectInput = z.input<typeof updateProjectSchema>;
export type UpdateProjectData = z.output<typeof updateProjectSchema>;
export type ListProjectsQuery = z.output<typeof listProjectsQuerySchema>;
