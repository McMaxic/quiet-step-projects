-- Opt-in, privacy-minimised cross-device progress snapshot. No diary/calorie/note data.

create table if not exists public.player_progress_snapshots (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  summary jsonb not null default '{}'::jsonb check (jsonb_typeof(summary)='object'),
  updated_at timestamptz not null default now()
);
alter table public.player_progress_snapshots enable row level security;
drop policy if exists "Players read own progress snapshot" on public.player_progress_snapshots;
create policy "Players read own progress snapshot" on public.player_progress_snapshots for select to authenticated using(auth.uid()=user_id);
revoke all on public.player_progress_snapshots from anon,authenticated;
grant select on public.player_progress_snapshots to authenticated;

create or replace function public.save_my_progress(p_summary jsonb)
returns timestamptz language plpgsql security definer set search_path=public,pg_temp
as $$
declare me uuid:=auth.uid(); item record; numeric_value numeric;
  allowed_keys text[]:=array[
    'arcade_total','arcade_wins','arcade_passed_count','snake_starts','snake_wins','snake_losses','snake_best',
    'meowl_starts','meowl_best','meowl_feathers','relax_starts','relax_passed_count','relax_favorites_count',
    'click_pet_actions','click_bubbles','click_spins','activity_completions','activity_done_today','activity_streak'
  ];
  saved_at timestamptz;
begin
  if me is null then raise exception 'Authentication required'; end if;
  if p_summary is null or jsonb_typeof(p_summary)<>'object' or octet_length(p_summary::text)>4096 then raise exception 'Invalid progress snapshot'; end if;
  for item in select key,value from jsonb_each(p_summary) loop
    if not (item.key=any(allowed_keys)) then raise exception 'Unsupported progress field'; end if;
    if jsonb_typeof(item.value)<>'number' then raise exception 'Progress fields must be numeric'; end if;
    numeric_value:=item.value::text::numeric;
    if numeric_value<0 or numeric_value>1000000000 or trunc(numeric_value)<>numeric_value then raise exception 'Invalid progress value'; end if;
  end loop;
  insert into public.player_progress_snapshots(user_id,summary,updated_at)
    values(me,p_summary,now())
    on conflict(user_id) do update set summary=public.player_progress_snapshots.summary || coalesce((
      select jsonb_object_agg(incoming.key,
        greatest(coalesce((public.player_progress_snapshots.summary->>incoming.key)::numeric,0),incoming.value::text::numeric))
      from jsonb_each(excluded.summary) as incoming(key,value)
    ),'{}'::jsonb),updated_at=now()
    returning updated_at into saved_at;
  return saved_at;
end;
$$;

create or replace function public.get_my_progress()
returns table(summary jsonb,updated_at timestamptz)
language plpgsql stable security definer set search_path=public,pg_temp
as $$
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  return query select s.summary,s.updated_at from public.player_progress_snapshots s where s.user_id=auth.uid();
end;
$$;

create or replace function public.admin_player_progress(p_user_id uuid)
returns table(summary jsonb,updated_at timestamptz)
language plpgsql stable security definer set search_path=public,pg_temp
as $$
begin
  if not public.is_project_admin() then raise exception 'Administrator access required'; end if;
  return query select s.summary,s.updated_at from public.player_progress_snapshots s where s.user_id=p_user_id;
end;
$$;

revoke all on function public.save_my_progress(jsonb) from public;
revoke all on function public.get_my_progress() from public;
revoke all on function public.admin_player_progress(uuid) from public;
grant execute on function public.save_my_progress(jsonb) to authenticated;
grant execute on function public.get_my_progress() to authenticated;
grant execute on function public.admin_player_progress(uuid) to authenticated;
