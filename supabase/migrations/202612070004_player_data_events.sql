-- Player activity journal and global / individual platform events.
-- Client-submitted game records are telemetry, not tamper-proof scores.

create table if not exists public.player_events (
  id uuid primary key default gen_random_uuid(),
  client_event_id uuid not null default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  event_type text not null check (event_type in ('game_started', 'game_completed', 'score_reported')),
  game_slug text not null check (game_slug ~ '^[a-z0-9-]{1,48}$'),
  score integer check (score is null or score between 0 and 1000000000),
  created_at timestamptz not null default now(),
  unique (user_id, client_event_id)
);
create index if not exists player_events_user_time_idx on public.player_events (user_id, created_at desc);
create index if not exists player_events_game_type_idx on public.player_events (game_slug, event_type, created_at desc);
alter table public.player_events enable row level security;
drop policy if exists "Users read own player events" on public.player_events;
create policy "Users read own player events" on public.player_events for select to authenticated using (auth.uid() = user_id);
revoke all on public.player_events from anon, authenticated;
grant select on public.player_events to authenticated;

create table if not exists public.platform_events (
  id uuid primary key default gen_random_uuid(),
  event_type text not null check (event_type in ('announcement', 'maintenance', 'seasonal', 'reward')),
  audience text not null check (audience in ('global', 'player')),
  target_user_id uuid references public.profiles(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 3 and 100),
  body text not null check (char_length(btrim(body)) between 1 and 1200),
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  constraint platform_events_audience_target check ((audience = 'global' and target_user_id is null) or (audience = 'player' and target_user_id is not null)),
  constraint platform_events_time_range check (ends_at is null or ends_at > starts_at)
);
create index if not exists platform_events_global_time_idx on public.platform_events (starts_at desc) where audience = 'global';
create index if not exists platform_events_player_time_idx on public.platform_events (target_user_id, starts_at desc) where audience = 'player';
alter table public.platform_events enable row level security;
revoke all on public.platform_events from anon, authenticated;

create table if not exists public.platform_event_reads (
  event_id uuid not null references public.platform_events(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key (event_id, user_id)
);
alter table public.platform_event_reads enable row level security;
drop policy if exists "Users read own event receipts" on public.platform_event_reads;
create policy "Users read own event receipts" on public.platform_event_reads for select to authenticated using (auth.uid() = user_id);
revoke all on public.platform_event_reads from anon, authenticated;
grant select on public.platform_event_reads to authenticated;

create or replace function public.record_player_event(p_client_event_id uuid, p_event_type text, p_game_slug text, p_score integer default null)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare me uuid := auth.uid(); event_id uuid;
begin
  if me is null then raise exception 'Authentication required'; end if;
  if p_client_event_id is null then raise exception 'Invalid event id'; end if;
  if p_event_type not in ('game_started', 'game_completed', 'score_reported') then raise exception 'Unsupported event'; end if;
  if p_game_slug is null or p_game_slug !~ '^[a-z0-9-]{1,48}$' then raise exception 'Invalid game'; end if;
  if p_score is not null and p_score not between 0 and 1000000000 then raise exception 'Invalid score'; end if;
  select e.id into event_id from public.player_events e where e.user_id = me and e.client_event_id = p_client_event_id;
  if found then return event_id; end if;
  if (select count(*) from public.player_events e where e.user_id = me and e.created_at > now() - interval '1 minute') >= 60 then
    raise exception 'Event rate limit reached';
  end if;
  insert into public.player_events (client_event_id, user_id, event_type, game_slug, score)
  values (p_client_event_id, me, p_event_type, p_game_slug, case when p_event_type = 'score_reported' then p_score else null end)
  on conflict (user_id, client_event_id) do update set client_event_id = excluded.client_event_id
  returning id into event_id;
  return event_id;
end;
$$;

create or replace function public.my_platform_events(p_limit integer default 30)
returns table (event_id uuid, event_type text, title text, body text, starts_at timestamptz, ends_at timestamptz, created_at timestamptz, is_read boolean)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Authentication required'; end if;
  return query
    select e.id, e.event_type, e.title, e.body, e.starts_at, e.ends_at, e.created_at,
           exists (select 1 from public.platform_event_reads r where r.event_id = e.id and r.user_id = me)
    from public.platform_events e
    where e.starts_at <= now() and (e.ends_at is null or e.ends_at > now())
      and (e.audience = 'global' or e.target_user_id = me)
    order by e.starts_at desc, e.created_at desc
    limit greatest(1, least(coalesce(p_limit, 30), 100));
end;
$$;

create or replace function public.mark_platform_event_read(p_event_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Authentication required'; end if;
  if not exists (
    select 1 from public.platform_events e
    where e.id = p_event_id and e.starts_at <= now() and (e.ends_at is null or e.ends_at > now())
      and (e.audience = 'global' or e.target_user_id = me)
  ) then raise exception 'Event not found'; end if;
  insert into public.platform_event_reads (event_id, user_id) values (p_event_id, me) on conflict do nothing;
  return true;
end;
$$;

create or replace function public.admin_player_summary(p_user_id uuid)
returns table (user_id uuid, username text, display_name text, bio text, joined_at timestamptz, starts bigint, completions bigint, reported_scores bigint, best_reported_score integer, last_activity timestamptz)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_project_admin() then raise exception 'Administrator access required'; end if;
  return query
    select p.id, p.username, p.display_name, p.bio, p.created_at,
      count(e.id) filter (where e.event_type = 'game_started'),
      count(e.id) filter (where e.event_type = 'game_completed'),
      count(e.id) filter (where e.event_type = 'score_reported'),
      max(e.score) filter (where e.event_type = 'score_reported'),
      max(e.created_at)
    from public.profiles p left join public.player_events e on e.user_id = p.id
    where p.id = p_user_id
    group by p.id;
end;
$$;

create or replace function public.admin_player_events(p_user_id uuid, p_limit integer default 50, p_offset integer default 0)
returns table (event_type text, game_slug text, score integer, occurred_at timestamptz)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_project_admin() then raise exception 'Administrator access required'; end if;
  return query
    select e.event_type, e.game_slug, e.score, e.created_at
    from public.player_events e where e.user_id = p_user_id
    order by e.created_at desc
    limit greatest(1, least(coalesce(p_limit, 50), 100))
    offset greatest(0, coalesce(p_offset, 0));
end;
$$;

create or replace function public.admin_publish_platform_event(
  p_event_type text, p_audience text, p_target_user_id uuid, p_title text, p_body text,
  p_starts_at timestamptz default now(), p_ends_at timestamptz default null
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare me uuid := auth.uid(); event_id uuid;
begin
  if me is null or not public.is_project_admin() then raise exception 'Administrator access required'; end if;
  if p_event_type not in ('announcement', 'maintenance', 'seasonal', 'reward') then raise exception 'Unsupported event type'; end if;
  if p_audience not in ('global', 'player') then raise exception 'Invalid audience'; end if;
  if p_audience = 'global' and p_target_user_id is not null then raise exception 'Global event cannot target a player'; end if;
  if p_audience = 'player' and not exists (select 1 from public.profiles p where p.id = p_target_user_id) then raise exception 'Player not found'; end if;
  if char_length(btrim(coalesce(p_title,''))) not between 3 and 100 then raise exception 'Title must be 3–100 characters'; end if;
  if char_length(btrim(coalesce(p_body,''))) not between 1 and 1200 then raise exception 'Message must be 1–1200 characters'; end if;
  if p_starts_at is null or (p_ends_at is not null and p_ends_at <= p_starts_at) then raise exception 'Invalid event schedule'; end if;
  insert into public.platform_events(event_type,audience,target_user_id,title,body,starts_at,ends_at,created_by)
  values(p_event_type,p_audience,p_target_user_id,btrim(p_title),btrim(p_body),p_starts_at,p_ends_at,me)
  returning id into event_id;
  return event_id;
end;
$$;

create or replace function public.admin_list_platform_events(p_limit integer default 50, p_offset integer default 0)
returns table (event_id uuid, event_type text, audience text, target_user_id uuid, title text, body text, starts_at timestamptz, ends_at timestamptz, created_at timestamptz)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_project_admin() then raise exception 'Administrator access required'; end if;
  return query select e.id,e.event_type,e.audience,e.target_user_id,e.title,e.body,e.starts_at,e.ends_at,e.created_at
    from public.platform_events e order by e.created_at desc
    limit greatest(1,least(coalesce(p_limit,50),100)) offset greatest(0,coalesce(p_offset,0));
end;
$$;

revoke all on function public.record_player_event(uuid,text,text,integer) from public;
revoke all on function public.my_platform_events(integer) from public;
revoke all on function public.mark_platform_event_read(uuid) from public;
revoke all on function public.admin_player_summary(uuid) from public;
revoke all on function public.admin_player_events(uuid,integer,integer) from public;
revoke all on function public.admin_publish_platform_event(text,text,uuid,text,text,timestamptz,timestamptz) from public;
revoke all on function public.admin_list_platform_events(integer,integer) from public;
grant execute on function public.record_player_event(uuid,text,text,integer) to authenticated;
grant execute on function public.my_platform_events(integer) to authenticated;
grant execute on function public.mark_platform_event_read(uuid) to authenticated;
grant execute on function public.admin_player_summary(uuid) to authenticated;
grant execute on function public.admin_player_events(uuid,integer,integer) to authenticated;
grant execute on function public.admin_publish_platform_event(text,text,uuid,text,text,timestamptz,timestamptz) to authenticated;
grant execute on function public.admin_list_platform_events(integer,integer) to authenticated;

comment on table public.player_events is 'Minimal game activity telemetry; scores are client-reported and not tamper-proof.';
comment on table public.platform_events is 'Admin-authored, plain-text global or individual notices.';
