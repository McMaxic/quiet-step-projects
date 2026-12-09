-- Server-verified achievements and leaderboard for room tic-tac-toe only.
-- Client-reported scores from other games are deliberately excluded.

create table if not exists public.achievement_catalog (
  code text primary key check (code ~ '^[a-z0-9_]{3,48}$'),
  title text not null check (char_length(title) between 2 and 80),
  description text not null check (char_length(description) between 2 and 240),
  created_at timestamptz not null default now()
);
insert into public.achievement_catalog(code,title,description) values
 ('first_match','Первый матч','Заверши первую сетевую партию в крестики-нолики.'),
 ('first_win','Первая победа','Выиграй сетевую партию в крестики-нолики.'),
 ('five_wins','Пять побед','Выиграй пять сетевых партий.'),
 ('ten_wins','Десять побед','Выиграй десять сетевых партий.'),
 ('first_draw','Ничья','Заверши сетевую партию вничью.')
on conflict(code) do nothing;
alter table public.achievement_catalog enable row level security;
drop policy if exists "Authenticated users read achievements" on public.achievement_catalog;
create policy "Authenticated users read achievements" on public.achievement_catalog for select to authenticated using(true);
revoke all on public.achievement_catalog from anon,authenticated;
grant select on public.achievement_catalog to authenticated;

create table if not exists public.room_results (
  room_id uuid not null references public.game_rooms(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  game_slug text not null check (game_slug='tic-tac-toe'),
  result text not null check (result in ('win','loss','draw')),
  completed_at timestamptz not null default now(),
  primary key(room_id,user_id)
);
create index if not exists room_results_user_game_idx on public.room_results(user_id,game_slug,completed_at desc);
alter table public.room_results enable row level security;
drop policy if exists "Players read own verified results" on public.room_results;
create policy "Players read own verified results" on public.room_results for select to authenticated using(auth.uid()=user_id);
revoke all on public.room_results from anon,authenticated;
grant select on public.room_results to authenticated;

create table if not exists public.user_achievements (
  user_id uuid not null references public.profiles(id) on delete cascade,
  achievement_code text not null references public.achievement_catalog(code) on delete restrict,
  earned_at timestamptz not null default now(),
  primary key(user_id,achievement_code)
);
alter table public.user_achievements enable row level security;
drop policy if exists "Players read own achievements" on public.user_achievements;
create policy "Players read own achievements" on public.user_achievements for select to authenticated using(auth.uid()=user_id);
revoke all on public.user_achievements from anon,authenticated;
grant select on public.user_achievements to authenticated;

alter table public.user_notifications drop constraint if exists user_notifications_kind_check;
alter table public.user_notifications add constraint user_notifications_kind_check
  check(kind in ('friend_request','friend_accepted','direct_message','room_invite','achievement'));

create or replace function public.record_finished_ttt_match()
returns trigger language plpgsql security definer set search_path=public,pg_temp
as $$
declare winner uuid; draw boolean; member record; outcome text; win_total bigint; match_total bigint; new_award text; award record;
begin
  if new.status<>'finished' or old.status='finished' or new.game_slug<>'tic-tac-toe' then return new; end if;
  select s.winner_id,s.is_draw into winner,draw from public.room_game_state s where s.room_id=new.id;
  if not found then return new; end if;
  for member in select m.user_id from public.room_members m where m.room_id=new.id loop
    outcome:=case when draw then 'draw' when member.user_id=winner then 'win' else 'loss' end;
    insert into public.room_results(room_id,user_id,game_slug,result) values(new.id,member.user_id,new.game_slug,outcome)
    on conflict(room_id,user_id) do nothing;
    if not found then continue; end if;
    select count(*) into match_total from public.room_results r where r.user_id=member.user_id and r.game_slug='tic-tac-toe';
    select count(*) into win_total from public.room_results r where r.user_id=member.user_id and r.game_slug='tic-tac-toe' and r.result='win';
    for award in
      select c.code,c.title from public.achievement_catalog c where
        (c.code='first_match' and match_total>=1) or
        (c.code='first_win' and win_total>=1) or
        (c.code='five_wins' and win_total>=5) or
        (c.code='ten_wins' and win_total>=10) or
        (c.code='first_draw' and outcome='draw')
    loop
      insert into public.user_achievements(user_id,achievement_code) values(member.user_id,award.code) on conflict do nothing;
      if found then
        insert into public.user_notifications(recipient_id,actor_id,kind,entity_id,body)
        values(member.user_id,null,'achievement',null,'Достижение получено: '||award.title);
      end if;
    end loop;
  end loop;
  return new;
end;
$$;
revoke all on function public.record_finished_ttt_match() from public,anon,authenticated;
drop trigger if exists completed_room_match_record_results on public.game_rooms;
create trigger completed_room_match_record_results after update of status on public.game_rooms
for each row when (new.status='finished') execute function public.record_finished_ttt_match();

create or replace function public.my_verified_game_stats()
returns table(game_slug text,matches bigint,wins bigint,losses bigint,draws bigint,points bigint)
language sql stable security definer set search_path=public,pg_temp
as $$
  select r.game_slug,count(*)::bigint,
    count(*) filter(where r.result='win')::bigint,
    count(*) filter(where r.result='loss')::bigint,
    count(*) filter(where r.result='draw')::bigint,
    (count(*) filter(where r.result='win')*3+count(*) filter(where r.result='draw'))::bigint
  from public.room_results r where r.user_id=auth.uid() group by r.game_slug;
$$;

create or replace function public.my_achievements()
returns table(code text,title text,description text,earned_at timestamptz)
language sql stable security definer set search_path=public,pg_temp
as $$
  select c.code,c.title,c.description,u.earned_at from public.user_achievements u
  join public.achievement_catalog c on c.code=u.achievement_code where u.user_id=auth.uid()
  order by u.earned_at desc;
$$;

create or replace function public.ttt_leaderboard(p_limit integer default 50)
returns table(user_id uuid,username text,display_name text,matches bigint,wins bigint,draws bigint,points bigint)
language plpgsql stable security definer set search_path=public,pg_temp
as $$
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  return query select p.id,p.username,p.display_name,count(*)::bigint,
    count(*) filter(where r.result='win')::bigint,
    count(*) filter(where r.result='draw')::bigint,
    (count(*) filter(where r.result='win')*3+count(*) filter(where r.result='draw'))::bigint
  from public.room_results r join public.profiles p on p.id=r.user_id
  where r.game_slug='tic-tac-toe' group by p.id,p.username,p.display_name
  order by (count(*) filter(where r.result='win')*3+count(*) filter(where r.result='draw')) desc,
    count(*) filter(where r.result='win') desc,p.username
  limit greatest(1,least(coalesce(p_limit,50),100));
end;
$$;

revoke all on function public.my_verified_game_stats() from public;
revoke all on function public.my_achievements() from public;
revoke all on function public.ttt_leaderboard(integer) from public;
grant execute on function public.my_verified_game_stats() to authenticated;
grant execute on function public.my_achievements() to authenticated;
grant execute on function public.ttt_leaderboard(integer) to authenticated;

do $$ begin alter publication supabase_realtime add table public.user_achievements; exception when duplicate_object then null; end $$;
