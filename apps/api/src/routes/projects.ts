import { Router } from 'express';
import {
  createProjectSchema,
  listProjectsQuerySchema,
  projectIdParamsSchema,
  updateProjectSchema,
  type CreateProjectData,
  type ListProjectsQuery,
  type UpdateProjectData,
} from '@todo/shared';
import { getAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { createProject, deleteProject, listProjects, updateProject } from '../services/projects';

export const projectsRouter = Router();

projectsRouter.get('/projects', validate({ query: listProjectsQuerySchema }), async (req, res) => {
  const { supabase } = getAuth(req);
  const data = await listProjects(supabase, req.query as unknown as ListProjectsQuery);
  res.json({ data });
});

projectsRouter.post('/projects', validate({ body: createProjectSchema }), async (req, res) => {
  const { supabase } = getAuth(req);
  const data = await createProject(supabase, req.body as CreateProjectData);
  res.status(201).json({ data });
});

projectsRouter.patch(
  '/projects/:id',
  validate({ params: projectIdParamsSchema, body: updateProjectSchema }),
  async (req, res) => {
    const { supabase } = getAuth(req);
    const data = await updateProject(
      supabase,
      String(req.params.id),
      req.body as UpdateProjectData,
    );
    res.json({ data });
  },
);

projectsRouter.delete(
  '/projects/:id',
  validate({ params: projectIdParamsSchema }),
  async (req, res) => {
    const { supabase } = getAuth(req);
    await deleteProject(supabase, String(req.params.id));
    res.status(204).end();
  },
);
