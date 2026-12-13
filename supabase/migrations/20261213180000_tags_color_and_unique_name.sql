-- Tags get a colour, and their names become unique per user regardless of case
-- ("Urgent" and "urgent" are the same tag).

alter table public.tags add column color text not null default '#64748b';

alter table public.tags drop constraint tags_user_id_name_key;

create unique index tags_user_id_lower_name_key on public.tags (user_id, lower(name));
