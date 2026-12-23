drop table if exists chest_opens;
drop table if exists chests;

create table chests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  title text not null check (char_length(title) between 3 and 120),
  url text not null,
  description text check (description is null or char_length(description) <= 500),
  status text not null default 'visible' check (status in ('visible', 'hidden')),
  created_at timestamptz not null default now()
);

create index if not exists chests_created_at_idx on chests (created_at desc);
create index if not exists chests_user_id_idx on chests (user_id);
create unique index if not exists chests_one_per_user on chests (user_id);

create or replace function random_visible_chests(limit_count int default 50)
returns setof chests
language sql
stable
as $$
  select * from chests
  where status = 'visible'
  order by random()
  limit limit_count;
$$;
