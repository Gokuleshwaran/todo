import { Router } from 'express';
import {
  completeTaskSchema,
  createSubtaskSchema,
  createTaskSchema,
  listTasksQuerySchema,
  reorderTasksSchema,
  taskCountsQuerySchema,
  taskIdParamsSchema,
  updateTaskSchema,
  type CompleteTaskInput,
  type CreateSubtaskData,
  type CreateTaskData,
  type ListTasksQuery,
  type ReorderTasksInput,
  type TaskCountsQuery,
  type UpdateTaskData,
} from '@todo/shared';
import { getAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';
import {
  countTasks,
  createSubtask,
  createTask,
  deleteTask,
  getTask,
  listTasks,
  reorderTasks,
  setTaskCompleted,
  updateTask,
} from '../services/tasks';

export const tasksRouter = Router();

tasksRouter.get('/tasks', validate({ query: listTasksQuerySchema }), async (req, res) => {
  const { supabase } = getAuth(req);
  const data = await listTasks(supabase, req.query as unknown as ListTasksQuery);
  res.json({ data });
});

// Registered before /tasks/:id so "counts" is not read as a task id.
tasksRouter.get('/tasks/counts', validate({ query: taskCountsQuerySchema }), async (req, res) => {
  const { supabase } = getAuth(req);
  const data = await countTasks(supabase, req.query as unknown as TaskCountsQuery);
  res.json({ data });
});

tasksRouter.post('/tasks', validate({ body: createTaskSchema }), async (req, res) => {
  const { supabase } = getAuth(req);
  const data = await createTask(supabase, req.body as CreateTaskData);
  res.status(201).json({ data });
});

tasksRouter.get('/tasks/:id', validate({ params: taskIdParamsSchema }), async (req, res) => {
  const { supabase } = getAuth(req);
  const data = await getTask(supabase, String(req.params.id));
  res.json({ data });
});

// Registered before /tasks/:id so "reorder" is not read as a task id.
tasksRouter.patch('/tasks/reorder', validate({ body: reorderTasksSchema }), async (req, res) => {
  const { supabase } = getAuth(req);
  const data = await reorderTasks(supabase, req.body as ReorderTasksInput);
  res.json({ data });
});

tasksRouter.patch(
  '/tasks/:id',
  validate({ params: taskIdParamsSchema, body: updateTaskSchema }),
  async (req, res) => {
    const { supabase } = getAuth(req);
    const data = await updateTask(supabase, String(req.params.id), req.body as UpdateTaskData);
    res.json({ data });
  },
);

tasksRouter.patch(
  '/tasks/:id/complete',
  validate({ params: taskIdParamsSchema, body: completeTaskSchema }),
  async (req, res) => {
    const { supabase } = getAuth(req);
    const data = await setTaskCompleted(
      supabase,
      String(req.params.id),
      req.body as CompleteTaskInput,
    );
    res.json({ data });
  },
);

tasksRouter.delete('/tasks/:id', validate({ params: taskIdParamsSchema }), async (req, res) => {
  const { supabase } = getAuth(req);
  await deleteTask(supabase, String(req.params.id));
  res.status(204).end();
});

tasksRouter.post(
  '/tasks/:id/subtasks',
  validate({ params: taskIdParamsSchema, body: createSubtaskSchema }),
  async (req, res) => {
    const { supabase } = getAuth(req);
    const data = await createSubtask(
      supabase,
      String(req.params.id),
      req.body as CreateSubtaskData,
    );
    res.status(201).json({ data });
  },
);
