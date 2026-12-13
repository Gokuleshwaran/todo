# Daily Work Todo App

Personal todo app: Next.js web (`apps/web`), Express API (`apps/api`), shared Zod schemas (`packages/shared`), Supabase Postgres (`supabase/migrations`).

Before changing any feature, endpoint, table or view, load the `todo-app` skill (`.claude/skills/todo-app/SKILL.md`). It holds the feature spec, data model and the rules for this repo.

Key rules, in short:
- All data access goes through the Express API; the web app uses Supabase only for auth.
- Express uses a per-request Supabase client with the user's token so RLS applies. No service-role key for user requests.
- Every route validates input with a Zod schema from `@todo/shared` and has a test.
- Schema changes only as new files in `supabase/migrations/`.

Commands (repo root): `npm run dev`, `npm run test`, `npm run typecheck`, `npm run lint`, `npm run build`.
