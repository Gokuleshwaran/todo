-- Per-user settings: one row per user, created on the first save.
create table public.user_settings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- Tasks the user aims to complete per day; null means no goal.
  daily_task_goal smallint,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint user_settings_user_id_key unique (user_id),
  constraint user_settings_daily_task_goal_check
    check (daily_task_goal is null or daily_task_goal between 1 and 50)
);

create trigger set_updated_at before update on public.user_settings
  for each row execute function public.set_updated_at();

alter table public.user_settings enable row level security;

create policy user_settings_select on public.user_settings
  for select to authenticated using (user_id = (select auth.uid()));
create policy user_settings_insert on public.user_settings
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy user_settings_update on public.user_settings
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy user_settings_delete on public.user_settings
  for delete to authenticated using (user_id = (select auth.uid()));
