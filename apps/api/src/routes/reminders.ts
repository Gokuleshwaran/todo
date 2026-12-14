import { Router } from 'express';
import { dueRemindersQuerySchema, taskIdParamsSchema, type DueRemindersQuery } from '@todo/shared';
import { getAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { acknowledgeReminder, dueReminders } from '../services/reminders';

export const remindersRouter = Router();

remindersRouter.get(
  '/reminders/due',
  validate({ query: dueRemindersQuerySchema }),
  async (req, res) => {
    const { supabase } = getAuth(req);
    const { now } = req.query as unknown as DueRemindersQuery;
    const data = await dueReminders(supabase, now);
    res.json({ data });
  },
);

remindersRouter.post(
  '/reminders/:id/ack',
  validate({ params: taskIdParamsSchema }),
  async (req, res) => {
    const { supabase } = getAuth(req);
    const acknowledged = await acknowledgeReminder(supabase, String(req.params.id));
    res.json({ data: { acknowledged } });
  },
);
