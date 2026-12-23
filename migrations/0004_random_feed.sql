create or replace function random_visible_posts(limit_count int default 50)
returns setof posts
language sql
stable
as $$
  select * from posts
  where status = 'visible'
  order by random()
  limit limit_count;
$$;
