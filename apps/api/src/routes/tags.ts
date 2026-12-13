import { Router } from 'express';
import {
  createTagSchema,
  tagIdParamsSchema,
  updateTagSchema,
  type CreateTagData,
  type UpdateTagData,
} from '@todo/shared';
import { getAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { createTag, deleteTag, listTags, updateTag } from '../services/tags';

export const tagsRouter = Router();

tagsRouter.get('/tags', async (req, res) => {
  const { supabase } = getAuth(req);
  const data = await listTags(supabase);
  res.json({ data });
});

tagsRouter.post('/tags', validate({ body: createTagSchema }), async (req, res) => {
  const { supabase } = getAuth(req);
  const data = await createTag(supabase, req.body as CreateTagData);
  res.status(201).json({ data });
});

tagsRouter.patch(
  '/tags/:id',
  validate({ params: tagIdParamsSchema, body: updateTagSchema }),
  async (req, res) => {
    const { supabase } = getAuth(req);
    const data = await updateTag(supabase, String(req.params.id), req.body as UpdateTagData);
    res.json({ data });
  },
);

tagsRouter.delete('/tags/:id', validate({ params: tagIdParamsSchema }), async (req, res) => {
  const { supabase } = getAuth(req);
  await deleteTag(supabase, String(req.params.id));
  res.status(204).end();
});
