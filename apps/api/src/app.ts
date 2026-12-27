import cors from 'cors';
import express, { Router, type Express } from 'express';
import helmet from 'helmet';
import type { Env } from './config/env';
import { createRequestClient, createTokenVerifier } from './lib/supabase';
import { requireAuth, type AuthDeps } from './middleware/auth';
import { errorHandler, notFoundHandler } from './middleware/error';
import { healthRouter } from './routes/health';
import { myDayRouter } from './routes/myDay';
import { projectsRouter } from './routes/projects';
import { remindersRouter } from './routes/reminders';
import { reviewsRouter } from './routes/reviews';
import { settingsRouter } from './routes/settings';
import { statsRouter } from './routes/stats';
import { tagsRouter } from './routes/tags';
import { tasksRouter } from './routes/tasks';
import { timeEntriesRouter } from './routes/timeEntries';

/** `deps` exists so tests can replace token verification and the Supabase client. */
export function createApp(env: Env, deps: Partial<AuthDeps> = {}): Express {
  const authDeps: AuthDeps = {
    verifyToken: deps.verifyToken ?? createTokenVerifier(env),
    createClient: deps.createClient ?? ((token) => createRequestClient(env, token)),
  };

  const app = express();

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({ origin: env.WEB_ORIGIN }));
  app.use(express.json());

  const v1 = Router();
  // Public routes go before requireAuth; everything after it needs a valid token.
  v1.use(healthRouter);
  v1.use(requireAuth(authDeps));
  v1.use(tasksRouter);
  v1.use(projectsRouter);
  v1.use(tagsRouter);
  v1.use(myDayRouter);
  v1.use(timeEntriesRouter);
  v1.use(reviewsRouter);
  v1.use(remindersRouter);
  v1.use(statsRouter);
  v1.use(settingsRouter);
  app.use('/api/v1', v1);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
