import { Router } from 'express';
import {
  createTaskSchema,
  listTasksQuerySchema,
  type CreateTaskData,
  type ListTasksQuery,
} from '@todo/shared';
import { getAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { createTask, listTasks } from '../services/tasks';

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
