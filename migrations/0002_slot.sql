create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  session_token text unique not null,
  created_at timestamptz not null default now()
);

create table if not exists clicks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  used_at timestamptz,
  ip_hash text,
  ua_hash text,
  status text not null default 'pending' check (status in ('pending', 'used', 'expired'))
);

create table if not exists posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  click_id uuid unique not null references clicks(id) on delete cascade,
  story text not null check (char_length(story) between 10 and 2000),
  url text not null,
  status text not null default 'visible' check (status in ('visible', 'hidden')),
  created_at timestamptz not null default now()
);

create table if not exists chests (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  reward_text text,
  active boolean not null default true,
  sort_order int not null default 0
);

create table if not exists chest_opens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  chest_id uuid not null references chests(id) on delete cascade,
  opened_at timestamptz not null default now(),
  unique (user_id, chest_id)
);

create index if not exists clicks_user_created_idx on clicks (user_id, created_at desc);
create index if not exists posts_created_idx on posts (created_at desc);

insert into chests (title, description, reward_text, sort_order)
select v.title, v.description, v.reward_text, v.sort_order
from (
  values
    ('Сундук новичка'::text, 'Открой после первого клика'::text, 'Значок «Я в деле»'::text, 1),
    ('Сундук охотника'::text, 'Открой после публикации поста'::text, 'Место в топе на 1 час'::text, 2),
    ('Сундук легенды'::text, 'Открой, когда наберёшь 10 кликов'::text, 'Особый статус в профиле'::text, 3)
) as v(title, description, reward_text, sort_order)
where not exists (select 1 from chests);
