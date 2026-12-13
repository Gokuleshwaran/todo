---
name: todo-app
description: Feature spec, architecture and coding conventions for the Daily Work Todo app (Next.js web, Express API, Supabase Postgres). Use before adding or changing any feature, endpoint, database table, or UI view in this repo.
---

# Daily Work Todo App

A personal todo web app for tracking daily work. Single user with login; all data is per-user so more users can be added later.

## Stack

| Layer | Tech |
|---|---|
| Web | Next.js (App Router) + React + TypeScript, Tailwind CSS, TanStack Query |
| API | Node.js + Express + TypeScript, REST under `/api/v1` |
| Shared | Zod schemas and inferred TS types in `packages/shared` |
| Database | Supabase Postgres with Row Level Security; Supabase Auth |
| Other libs | `@dnd-kit` (drag and drop), `date-fns` (dates), `recharts` (charts), `vitest` + `supertest` (tests) |

## Layout

```
apps/web/src
  app/(auth)/            login, signup
  app/(app)/             protected pages: today, upcoming, inbox, completed,
                         projects/[id], board, calendar, my-day, review, dashboard
  components/            UI components (feature folders: tasks/, board/, calendar/, timer/ ...)
  lib/api.ts             typed fetch wrapper that attaches the Supabase access token
  lib/supabase/          browser + server Supabase clients (auth only)
  hooks/                 TanStack Query hooks, one file per resource
apps/api/src
  index.ts               server start
  app.ts                 express app (exported for tests)
  middleware/            auth.ts, validate.ts, error.ts
  routes/                one router per resource
  services/              business logic (recurrence, stats, my-day)
  lib/supabase.ts        per-request Supabase client factory
packages/shared/src
  schemas/               one Zod schema file per resource
  index.ts               re-exports schemas and types
supabase/migrations/     timestamped SQL files
```

## Features (v1)

- **Core:** task add / edit / complete / delete; description; due date + time; priority P1–P4; quick-add (shortcut `q`).
- **Organize:** projects with colour, tags, Inbox (tasks with no project).
- **Views:** Today, Upcoming (next 7 days), Completed, per-project list, search + filters (project, tag, priority, status, date range).
- **Planning:** subtasks with progress on the parent; recurring tasks (daily / weekly on weekdays / monthly, every N); kanban board (todo / in_progress / done); calendar (month + week, drag to reschedule).
- **Tracking:** My Day (pick today's tasks, unfinished ones offered tomorrow); daily review (done list, time spent, note); per-task timer + Pomodoro 25/5 + manual entries; dashboard (completed per day/week, streak, completion rate, time per project); reminders (browser notification, overdue badge).
- **UX:** dark / light theme, responsive, optimistic updates.

**Out of scope for v1:** email/push reminders with the tab closed, sharing, natural-language dates, attachments, mobile app, offline mode. Do not build these unless the user asks.

## Data model

Every table has `id uuid`, `user_id uuid` (default `auth.uid()`), `created_at`, `updated_at`, and RLS enabled.

- `projects` — name, color, position, archived
- `tasks` — title, description, status (`todo` | `in_progress` | `done`), priority (1 = highest … 4 = none), due_date (`date`), due_time (`time`), remind_at (`timestamptz`), recurrence (`jsonb`: `{ freq: 'daily'|'weekly'|'monthly', interval: number, weekdays?: number[] }`), project_id, parent_id (subtask → parent), position, my_day_date, completed_at
- `tags`, `task_tags`
- `time_entries` — task_id, started_at, ended_at, duration_seconds, kind (`timer` | `pomodoro` | `manual`)
- `daily_reviews` — review_date (unique per user), note

## Rules

### Security
- The web app talks to Supabase **only for auth**. All data goes through the Express API.
- Express builds a Supabase client per request using the caller's access token, so RLS applies. Never use the service-role key to serve a user request.
- Every new table needs RLS enabled and a policy `user_id = auth.uid()` for select / insert / update / delete, in the same migration that creates it.
- Secrets live in git-ignored `.env` files. Only `NEXT_PUBLIC_*` values may reach the browser.

### API
- Routes: plural nouns, `/api/v1/<resource>`; actions as sub-paths (`PATCH /tasks/:id/complete`).
- Every route validates `body` / `query` / `params` with a Zod schema from `packages/shared` through the `validate` middleware. No hand-written validation in handlers.
- Success: `{ data: ... }`. Error: `{ error: { code, message, details? } }` with the right HTTP status. Throw `HttpError` and let `middleware/error.ts` format it.
- Handlers stay thin: parse → call a service or query → respond. Logic that is more than a query lives in `services/`.
- Every endpoint gets at least one Vitest + supertest test (happy path and one failure).

### Database
- Schema changes only through a new file in `supabase/migrations/` — never edit an applied migration.
- DB columns are `snake_case`; the API and web use the same `snake_case` field names (no mapping layer).
- Dates: `due_date` is a plain date in the user's local day; timestamps are `timestamptz` in UTC. "Today" is computed in the browser and sent to the API as `YYYY-MM-DD`.

### Web
- Server state lives in TanStack Query hooks in `hooks/`; components do not call `fetch` directly.
- Mutations that change a visible list use optimistic updates and roll back on error.
- Types come from `@todo/shared` (inferred from Zod), not redeclared.
- Components: `PascalCase.tsx`; hooks: `useThing.ts`; one component per file.
- Every list view handles loading, empty and error states.

### TypeScript
- `strict` on. No `any`; use `unknown` and narrow.
- No default exports except where Next.js requires them (pages, layouts).

## Commands

Run from the repo root:

| Command | Does |
|---|---|
| `npm run dev` | web on :3000 and api on :4000 |
| `npm run test` | Vitest in all workspaces |
| `npm run typecheck` | `tsc --noEmit` in all workspaces |
| `npm run lint` | ESLint in all workspaces |
| `npm run build` | production build of shared, api, web |

## Adding a feature — checklist

1. Migration in `supabase/migrations/` (table + indexes + RLS) if the schema changes.
2. Zod schema + types in `packages/shared`.
3. Route + service in `apps/api`, with tests.
4. Query hook in `apps/web/src/hooks`, then the UI.
5. `npm run typecheck && npm run lint && npm run test` pass before committing.
