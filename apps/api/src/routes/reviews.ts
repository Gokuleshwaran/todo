import { Router } from 'express';
import { reviewDateParamsSchema, saveReviewSchema, type SaveReviewInput } from '@todo/shared';
import { getAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { getReview, saveReviewNote } from '../services/reviews';

export const reviewsRouter = Router();

reviewsRouter.get(
  '/reviews/:date',
  validate({ params: reviewDateParamsSchema }),
  async (req, res) => {
    const { supabase } = getAuth(req);
    const data = await getReview(supabase, String(req.params.date));
    res.json({ data });
  },
);

reviewsRouter.put(
  '/reviews/:date',
  validate({ params: reviewDateParamsSchema, body: saveReviewSchema }),
  async (req, res) => {
    const { supabase } = getAuth(req);
    const { note } = req.body as SaveReviewInput;
    const data = await saveReviewNote(supabase, String(req.params.date), note);
    res.json({ data });
  },
);
