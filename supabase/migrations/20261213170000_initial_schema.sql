-- Initial schema for the Daily Work Todo app.
-- Every table: id uuid, user_id uuid default auth.uid(), created_at, updated_at,
-- an updated_at trigger, and Row Level Security limited to the owning user.

-- ---------------------------------------------------------------------------
-- updated_at trigger function
-- ---------------------------------------------------------------------------
create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- projects
-- ---------------------------------------------------------------------------
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 100),
  color text not null default '#64748b',
  position double precision not null default 0,
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index projects_user_id_idx on public.projects (user_id);

-- ---------------------------------------------------------------------------
-- tasks
-- ---------------------------------------------------------------------------
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 500),
  description text,
  status text not null default 'todo' check (status in ('todo', 'in_progress', 'done')),
  priority smallint not null default 4 check (priority between 1 and 4),
  due_date date,
  due_time time,
  remind_at timestamptz,
  reminded_at timestamptz,
  recurrence jsonb,
  -- Deleting a project moves its tasks to the Inbox.
  project_id uuid references public.projects (id) on delete set null,
  -- Deleting a task deletes its subtasks.
  parent_id uuid references public.tasks (id) on delete cascade,
  position double precision not null default 0,
  my_day_date date,
  completed_at timestamptz,
  completed_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint tasks_not_own_parent check (parent_id is null or parent_id <> id)
);

create index tasks_user_id_due_date_idx on public.tasks (user_id, due_date);
create index tasks_user_id_status_idx on public.tasks (user_id, status);
create index tasks_parent_id_idx on public.tasks (parent_id);
create index tasks_project_id_idx on public.tasks (project_id);

-- ---------------------------------------------------------------------------
-- tags
-- ---------------------------------------------------------------------------
create table public.tags (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 50),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint tags_user_id_name_key unique (user_id, name)
);

-- ---------------------------------------------------------------------------
-- task_tags
-- ---------------------------------------------------------------------------
create table public.task_tags (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  task_id uuid not null references public.tasks (id) on delete cascade,
  tag_id uuid not null references public.tags (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint task_tags_task_id_tag_id_key unique (task_id, tag_id)
);

create index task_tags_user_id_idx on public.task_tags (user_id);
create index task_tags_tag_id_idx on public.task_tags (tag_id);

-- ---------------------------------------------------------------------------
-- time_entries
-- ---------------------------------------------------------------------------
create table public.time_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  task_id uuid not null references public.tasks (id) on delete cascade,
  started_at timestamptz not null,
  ended_at timestamptz,
  duration_seconds integer check (duration_seconds is null or duration_seconds >= 0),
  entry_date date not null,
  kind text not null default 'timer' check (kind in ('timer', 'pomodoro', 'manual')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint time_entries_ended_after_started check (ended_at is null or ended_at >= started_at)
);

create index time_entries_task_id_idx on public.time_entries (task_id);
create index time_entries_user_id_entry_date_idx on public.time_entries (user_id, entry_date);

-- ---------------------------------------------------------------------------
-- daily_reviews
-- ---------------------------------------------------------------------------
create table public.daily_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  review_date date not null,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint daily_reviews_user_id_review_date_key unique (user_id, review_date)
);

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------
create trigger set_updated_at before update on public.projects
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.tasks
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.tags
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.task_tags
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.time_entries
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.daily_reviews
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security: a user can only reach their own rows
-- ---------------------------------------------------------------------------
alter table public.projects enable row level security;
alter table public.tasks enable row level security;
alter table public.tags enable row level security;
alter table public.task_tags enable row level security;
alter table public.time_entries enable row level security;
alter table public.daily_reviews enable row level security;

-- projects
create policy projects_select on public.projects
  for select to authenticated using (user_id = (select auth.uid()));
create policy projects_insert on public.projects
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy projects_update on public.projects
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy projects_delete on public.projects
  for delete to authenticated using (user_id = (select auth.uid()));

-- tasks
create policy tasks_select on public.tasks
  for select to authenticated using (user_id = (select auth.uid()));
create policy tasks_insert on public.tasks
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy tasks_update on public.tasks
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy tasks_delete on public.tasks
  for delete to authenticated using (user_id = (select auth.uid()));

-- tags
create policy tags_select on public.tags
  for select to authenticated using (user_id = (select auth.uid()));
create policy tags_insert on public.tags
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy tags_update on public.tags
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy tags_delete on public.tags
  for delete to authenticated using (user_id = (select auth.uid()));

-- task_tags
create policy task_tags_select on public.task_tags
  for select to authenticated using (user_id = (select auth.uid()));
create policy task_tags_insert on public.task_tags
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy task_tags_update on public.task_tags
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy task_tags_delete on public.task_tags
  for delete to authenticated using (user_id = (select auth.uid()));

-- time_entries
create policy time_entries_select on public.time_entries
  for select to authenticated using (user_id = (select auth.uid()));
create policy time_entries_insert on public.time_entries
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy time_entries_update on public.time_entries
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy time_entries_delete on public.time_entries
  for delete to authenticated using (user_id = (select auth.uid()));

-- daily_reviews
create policy daily_reviews_select on public.daily_reviews
  for select to authenticated using (user_id = (select auth.uid()));
create policy daily_reviews_insert on public.daily_reviews
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy daily_reviews_update on public.daily_reviews
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy daily_reviews_delete on public.daily_reviews
  for delete to authenticated using (user_id = (select auth.uid()));
