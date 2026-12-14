import { z } from 'zod';
import { recurrenceSchema } from './recurrence';
import { tagIdsSchema } from './tag';

export const TASK_TITLE_MAX_LENGTH = 500;
export const TASK_DESCRIPTION_MAX_LENGTH = 10_000;

export const taskStatusSchema = z.enum(['todo', 'in_progress', 'done']);
/** A status to filter a list by; `open` is every task that is not done. */
export const taskStatusFilterSchema = z.enum(['todo', 'in_progress', 'done', 'open']);

/** 1 is the highest priority (P1); 4 means no priority. */
export const taskPrioritySchema = z.number().int().min(1).max(4);

/** A plain calendar date in the user's local day, `YYYY-MM-DD`. */
export const dateStringSchema = z.iso.date('Use a date in YYYY-MM-DD format');

/** `HH:MM`, optionally with seconds (the database returns `HH:MM:SS`). */
export const timeStringSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/, 'Use a time in HH:MM format');

/** A step of a task, as embedded in its parent. */
export const subtaskSchema = z.object({
  id: z.string(),
  title: z.string(),
  status: taskStatusSchema,
  position: z.number(),
});

export const taskSchema = z.object({
  id: z.uuid(),
  user_id: z.uuid(),
  title: z.string(),
  description: z.string().nullable(),
  status: taskStatusSchema,
  priority: taskPrioritySchema,
  due_date: dateStringSchema.nullable(),
  due_time: timeStringSchema.nullable(),
  remind_at: z.string().nullable(),
  reminded_at: z.string().nullable(),
  recurrence: recurrenceSchema.nullable(),
  project_id: z.uuid().nullable(),
  parent_id: z.uuid().nullable(),
  position: z.number(),
  my_day_date: dateStringSchema.nullable(),
  completed_at: z.string().nullable(),
  completed_on: dateStringSchema.nullable(),
  /** Ids of the tags on this task. */
  tag_ids: z.array(z.uuid()),
  /** The task's steps in order; always empty for a subtask (one level only). */
  subtasks: z.array(subtaskSchema),
  /** Total time tracked on this task; a running timer counts once it is stopped. */
  tracked_seconds: z.number().int().min(0),
  created_at: z.string(),
  updated_at: z.string(),
});

/** A single task as returned by `GET /tasks/:id`. */
export const taskDetailSchema = taskSchema.extend({
  subtask_count: z.number().int().min(0),
});

const titleSchema = z
  .string()
  .trim()
  .min(1, 'Title is required')
  .max(TASK_TITLE_MAX_LENGTH, `Title must be at most ${TASK_TITLE_MAX_LENGTH} characters`);

const descriptionSchema = z
  .string()
  .trim()
  .max(TASK_DESCRIPTION_MAX_LENGTH, 'Description is too long')
  .transform((value) => (value === '' ? null : value))
  .nullable();

export const createTaskSchema = z
  .object({
    title: titleSchema,
    description: descriptionSchema.optional(),
    due_date: dateStringSchema.nullable().optional(),
    due_time: timeStringSchema.nullable().optional(),
    priority: taskPrioritySchema.optional(),
    project_id: z.uuid().nullable().optional(),
    /** Replaces the task's whole tag set. */
    tag_ids: tagIdsSchema.optional(),
    /** The repeat rule; null removes it. A repeating task needs a due date. */
    recurrence: recurrenceSchema.nullable().optional(),
    /** The day the task is planned for in My Day; null takes it out. */
    my_day_date: dateStringSchema.nullable().optional(),
  })
  .refine((value) => !value.due_time || Boolean(value.due_date), {
    path: ['due_time'],
    message: 'A due time needs a due date',
  })
  .refine((value) => !value.recurrence || Boolean(value.due_date), {
    path: ['recurrence'],
    message: 'A repeating task needs a due date',
  });

export const updateTaskSchema = z
  .object({
    title: titleSchema.optional(),
    description: descriptionSchema.optional(),
    due_date: dateStringSchema.nullable().optional(),
    due_time: timeStringSchema.nullable().optional(),
    priority: taskPrioritySchema.optional(),
    project_id: z.uuid().nullable().optional(),
    /** Replaces the task's whole tag set. */
    tag_ids: tagIdsSchema.optional(),
    /** The repeat rule; null removes it. A repeating task needs a due date. */
    recurrence: recurrenceSchema.nullable().optional(),
    /** The day the task is planned for in My Day; null takes it out. */
    my_day_date: dateStringSchema.nullable().optional(),
    /** Sort position among its siblings; used to reorder subtasks. */
    position: z.number().finite().optional(),
    /** When to remind the user (ISO date and time with zone); null removes the reminder. */
    remind_at: z.iso.datetime({ offset: true }).nullable().optional(),
    /** Board column. `done` completes the task, leaving `done` reopens it. */
    status: taskStatusSchema.optional(),
    /** The user's local date; needed when the status becomes `done`. */
    today: dateStringSchema.optional(),
  })
  .refine((value) => Object.values(value).some((field) => field !== undefined), {
    message: 'Provide at least one field to update',
  })
  .refine((value) => value.status !== 'done' || Boolean(value.today), {
    path: ['today'],
    message: 'today is required to complete a task',
  })
  .refine((value) => !(value.due_date === null && value.due_time), {
    path: ['due_time'],
    message: 'A due time needs a due date',
  })
  .refine((value) => !(value.due_date === null && value.recurrence), {
    path: ['recurrence'],
    message: 'A repeating task needs a due date',
  });

export const REORDER_MAX_ITEMS = 500;

/** New positions for a set of tasks, as sent after a drag on the board. */
export const reorderTasksSchema = z.object({
  items: z
    .array(z.object({ id: z.uuid(), position: z.number().finite() }))
    .min(1)
    .max(REORDER_MAX_ITEMS)
    .refine((items) => new Set(items.map((item) => item.id)).size === items.length, {
      message: 'Each task can appear only once',
    }),
});

export const createSubtaskSchema = z.object({
  title: titleSchema,
});

export const completeTaskSchema = z.object({
  completed: z.boolean(),
  /** The user's local date, used for `completed_on`. */
  today: dateStringSchema,
});

export const taskIdParamsSchema = z.object({
  id: z.uuid('Task id must be a UUID'),
});

export const SEARCH_MAX_LENGTH = 200;

/** Tasks per page in the Completed view. */
export const COMPLETED_PAGE_SIZE = 200;

/** How many days the Upcoming view covers, starting with today. */
export const UPCOMING_DAYS = 7;

/** The board's Done column shows tasks completed in this many days, today included. */
export const BOARD_DONE_DAYS = 7;

export const taskListViewSchema = z.enum([
  'all',
  'today',
  'upcoming',
  'inbox',
  'completed',
  'project',
  // Open tasks plus the ones completed recently, ordered by position.
  'board',
  // Every task due in a date range, open or done.
  'calendar',
  // Every task, open or done; meant to be narrowed with the filters below.
  'search',
]);

export const listTasksQuerySchema = z
  .object({
    view: taskListViewSchema.default('all'),
    /** The user's local date; required for the `today`, `upcoming` and `board` views. */
    today: dateStringSchema.optional(),
    /** Required for the `project` view; a filter in the other views. */
    project_id: z.uuid().optional(),
    /** Filter: title contains this text, ignoring case. */
    search: z.string().trim().min(1).max(SEARCH_MAX_LENGTH).optional(),
    /** Filter: tasks carrying this tag. */
    tag_id: z.uuid().optional(),
    priority: z.coerce.number().pipe(taskPrioritySchema).optional(),
    status: taskStatusFilterSchema.optional(),
    /** Filter: due on or after this date. */
    from: dateStringSchema.optional(),
    /** Filter: due on or before this date. */
    to: dateStringSchema.optional(),
    /** Completed view: page size. */
    limit: z.coerce.number().int().min(1).max(COMPLETED_PAGE_SIZE).optional(),
    /** Completed view: only tasks completed before this timestamp (the last one of the previous page). */
    before: z
      .string()
      .refine((value) => !Number.isNaN(Date.parse(value)), 'before must be a timestamp')
      .optional(),
  })
  .refine((value) => !['today', 'upcoming', 'board'].includes(value.view) || Boolean(value.today), {
    path: ['today'],
    message: 'today is required for this view',
  })
  .refine((value) => value.view !== 'project' || Boolean(value.project_id), {
    path: ['project_id'],
    message: 'project_id is required for the project view',
  })
  .refine((value) => value.view !== 'calendar' || Boolean(value.from && value.to), {
    path: ['from'],
    message: 'from and to are required for the calendar view',
  })
  .refine((value) => !value.from || !value.to || value.from <= value.to, {
    path: ['to'],
    message: 'to must not be before from',
  });

/** The query of `GET /tasks`: a view plus filters that can be combined. */
export const taskQuerySchema = listTasksQuerySchema;

export const taskCountsQuerySchema = z.object({
  /** The user's local date. */
  today: dateStringSchema,
});

/** Open top-level tasks per view, for the sidebar badges. */
export const taskCountsSchema = z.object({
  inbox: z.number().int().min(0),
  /** Due today or overdue. */
  today: z.number().int().min(0),
  /** Due before today and not done. */
  overdue: z.number().int().min(0),
});

export type TaskStatusFilter = z.infer<typeof taskStatusFilterSchema>;
export type TaskCountsQuery = z.infer<typeof taskCountsQuerySchema>;
export type TaskCounts = z.infer<typeof taskCountsSchema>;
export type ReorderTasksInput = z.infer<typeof reorderTasksSchema>;
export type Subtask = z.infer<typeof subtaskSchema>;
export type CreateSubtaskInput = z.input<typeof createSubtaskSchema>;
export type CreateSubtaskData = z.output<typeof createSubtaskSchema>;
export type TaskStatus = z.infer<typeof taskStatusSchema>;
export type Task = z.infer<typeof taskSchema>;
export type TaskDetail = z.infer<typeof taskDetailSchema>;
export type CreateTaskInput = z.input<typeof createTaskSchema>;
export type CreateTaskData = z.output<typeof createTaskSchema>;
export type UpdateTaskInput = z.input<typeof updateTaskSchema>;
export type UpdateTaskData = z.output<typeof updateTaskSchema>;
export type CompleteTaskInput = z.infer<typeof completeTaskSchema>;
export type TaskListView = z.infer<typeof taskListViewSchema>;
export type ListTasksQuery = z.output<typeof listTasksQuerySchema>;
