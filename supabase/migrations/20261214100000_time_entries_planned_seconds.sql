-- The planned length of a focus (Pomodoro) session. A session counts as
-- completed when its duration reaches this length; other entries leave it null.
alter table public.time_entries
  add column planned_seconds integer check (planned_seconds is null or planned_seconds > 0);
