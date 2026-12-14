import { createApp } from '../../src/app';
import { createFakeAuth } from './fakeAuth';
import { FakeDatabase } from './fakeSupabase';
import { testEnv } from './testEnv';

export const ALICE = '11111111-1111-4111-8111-111111111111';
export const BOB = '22222222-2222-4222-8222-222222222222';
export const ALICE_AUTH = { Authorization: 'Bearer alice-token' };
export const BOB_AUTH = { Authorization: 'Bearer bob-token' };

/** Column defaults of the `tasks` table, mirrored from the migration. */
const TASK_DEFAULTS = {
  description: null,
  status: 'todo',
  priority: 4,
  due_date: null,
  due_time: null,
  remind_at: null,
  reminded_at: null,
  recurrence: null,
  project_id: null,
  parent_id: null,
  position: 0,
  my_day_date: null,
  completed_at: null,
  completed_on: null,
};

/** The API with fake auth (alice-token, bob-token) and an in-memory database. */
export function createTasksTestApp() {
  const db = new FakeDatabase();
  db.setDefaults('tasks', TASK_DEFAULTS);
  db.setDefaults('projects', { color: '#64748b', position: 0, archived: false });
  db.setDefaults('tags', { color: '#64748b' });
  db.setDefaults('time_entries', {
    ended_at: null,
    duration_seconds: null,
    kind: 'timer',
    planned_seconds: null,
  });
  db.setDefaults('daily_reviews', { note: null });
  db.setDefaults('user_settings', { daily_task_goal: null });
  const app = createApp(testEnv, createFakeAuth(db, { 'alice-token': ALICE, 'bob-token': BOB }));
  return { app, db };
}
