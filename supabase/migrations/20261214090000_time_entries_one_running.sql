-- A running time entry has ended_at null. Only one timer runs at a time per user.
create unique index time_entries_one_running_per_user
  on public.time_entries (user_id)
  where ended_at is null;
