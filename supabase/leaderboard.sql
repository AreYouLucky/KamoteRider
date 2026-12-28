-- KamoteRider leaderboard. Paste all of this into the SQL editor of the Supabase project and press Run. Safe to run again.
-- Nobody can read or write the table directly. The game can only call the two functions at the end, which is why the
-- advisor lists them as open to everyone: they are meant to be.
-- The player id is a random secret that stays in the player's browser. The functions never give it out.

create table if not exists public.kamote_scores (
  player uuid primary key,
  name text not null check (char_length(name) between 2 and 16),
  best bigint not null default 0,
  best_metres int not null default 0,
  day date not null,
  day_best bigint not null default 0,
  day_metres int not null default 0,
  ride text not null default '',
  sent_at timestamptz not null default now()
);
create index if not exists kamote_scores_best on public.kamote_scores (best desc);
create index if not exists kamote_scores_day on public.kamote_scores (day, day_best desc);
alter table public.kamote_scores enable row level security;
revoke all on public.kamote_scores from public, anon, authenticated;

-- Hand in a ride. Gives back the place of today and of all time.
create or replace function public.kamote_submit(p_player uuid, p_name text, p_score bigint, p_metres int, p_secs int, p_ride text)
returns json language plpgsql security definer set search_path = '' as $$
declare
  v_name text := btrim(regexp_replace(regexp_replace(coalesce(p_name, ''), '[^[:alnum:]\u00C0-\u024F ._-]', '', 'g'), '\s+', ' ', 'g'));
  v_today date := (now() at time zone 'Asia/Manila')::date;
  v_row public.kamote_scores;
begin
  if p_player is null or char_length(v_name) not between 2 and 16 then raise exception 'bad name'; end if;
  -- Rides that cannot be: this stops simple cheating, not a clever cheater
  if p_score is null or p_metres is null or p_secs is null or p_secs not between 1 and 14400 or p_score < 0 or p_metres < 0
    or p_metres > p_secs::bigint * 130 + 500 or p_score > p_secs::bigint * 100000 then raise exception 'bad ride'; end if;

  insert into public.kamote_scores as t (player, name, best, best_metres, day, day_best, day_metres, ride)
  values (p_player, v_name, p_score, p_metres, v_today, p_score, p_metres, left(coalesce(p_ride, ''), 20))
  on conflict (player) do update set
    name = excluded.name,
    best = greatest(t.best, excluded.best),
    best_metres = case when excluded.best > t.best then excluded.best_metres else t.best_metres end,
    ride = case when excluded.best > t.best then excluded.ride else t.ride end,
    day = v_today,
    day_best = case when t.day = v_today then greatest(t.day_best, excluded.day_best) else excluded.day_best end,
    day_metres = case when t.day = v_today and t.day_best >= excluded.day_best then t.day_metres else excluded.day_metres end,
    sent_at = now()
  where t.sent_at < now() - interval '3 seconds'
  returning * into v_row;
  if v_row.player is null then raise exception 'too fast'; end if;

  return json_build_object(
    'today', (select count(*) + 1 from public.kamote_scores s where s.day = v_today and s.day_best > v_row.day_best),
    'ever', (select count(*) + 1 from public.kamote_scores s where s.best > v_row.best));
end $$;

-- The best 50, and the player's own line if it is further down
create or replace function public.kamote_top(p_player uuid, p_today boolean)
returns table (place bigint, name text, score bigint, metres int, me boolean)
language sql stable security definer set search_path = '' as $$
  with rows as (
    select s.player, s.name, case when p_today then s.day_best else s.best end as score, case when p_today then s.day_metres else s.best_metres end as metres
    from public.kamote_scores s where not coalesce(p_today, false) or s.day = (now() at time zone 'Asia/Manila')::date
  ), ranked as (select rank() over (order by r.score desc) as place, row_number() over (order by r.score desc, r.player) as line, r.* from rows r)
  select k.place, k.name, k.score, k.metres, k.player is not distinct from p_player from ranked k
  where k.line <= 50 or k.player = p_player order by k.line;
$$;

revoke all on function public.kamote_submit(uuid, text, bigint, int, int, text) from public;
revoke all on function public.kamote_top(uuid, boolean) from public;
grant execute on function public.kamote_submit(uuid, text, bigint, int, int, text) to anon, authenticated;
grant execute on function public.kamote_top(uuid, boolean) to anon, authenticated;
notify pgrst, 'reload schema';
