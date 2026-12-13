import { Router } from 'express';
import {
  completeTaskSchema,
  createTaskSchema,
  listTasksQuerySchema,
  taskIdParamsSchema,
  updateTaskSchema,
  type CompleteTaskInput,
  type CreateTaskData,
  type ListTasksQuery,
  type UpdateTaskData,
} from '@todo/shared';
import { getAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';
import {
  createTask,
  deleteTask,
  getTask,
  listTasks,
  setTaskCompleted,
  updateTask,
} from '../services/tasks';

export const tasksRouter = Router();

tasksRouter.get('/tasks', validate({ query: listTasksQuerySchema }), async (req, res) => {
  const { supabase } = getAuth(req);
  const data = await listTasks(supabase, req.query as unknown as ListTasksQuery);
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
