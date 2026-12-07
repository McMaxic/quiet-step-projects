-- Supabase-backed two-player rooms, real-time room chat and server-validated tic-tac-toe.
-- Apply after migrations 001-004.
create table if not exists public.game_rooms (
  id uuid primary key default gen_random_uuid(),
  room_code text not null unique check (room_code ~ '^[A-F0-9]{6}$'),
  host_id uuid not null references public.profiles(id) on delete cascade,
  game_slug text not null check (game_slug = 'tic-tac-toe'),
  is_private boolean not null default true,
  status text not null default 'waiting' check (status in ('waiting','playing','finished','closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists game_rooms_open_idx on public.game_rooms (created_at desc) where status='waiting' and not is_private;

create table if not exists public.room_members (
  room_id uuid not null references public.game_rooms(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  player_number smallint not null check (player_number in (1,2)),
  joined_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  primary key(room_id,user_id),
  unique(room_id,player_number)
);
create table if not exists public.room_game_state (
  room_id uuid primary key references public.game_rooms(id) on delete cascade,
  board integer[] not null default array[0,0,0,0,0,0,0,0,0],
  current_turn uuid references public.profiles(id) on delete set null,
  winner_id uuid references public.profiles(id) on delete set null,
  is_draw boolean not null default false,
  updated_at timestamptz not null default now(),
  check (array_length(board,1)=9),
  check (board <@ array[0,1,2])
);
create table if not exists public.room_messages (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.game_rooms(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 500),
  created_at timestamptz not null default now()
);
create index if not exists room_messages_room_time_idx on public.room_messages(room_id,created_at desc);

alter table public.game_rooms enable row level security;
alter table public.room_members enable row level security;
alter table public.room_game_state enable row level security;
alter table public.room_messages enable row level security;
revoke all on public.game_rooms,public.room_members,public.room_game_state,public.room_messages from anon,authenticated;
grant select on public.game_rooms,public.room_members,public.room_game_state,public.room_messages to authenticated;

create or replace function public.is_room_member(p_room_id uuid,p_user_id uuid)
returns boolean language sql stable security definer set search_path=public,pg_temp
as $$ select p_user_id=auth.uid() and exists(select 1 from public.room_members m where m.room_id=p_room_id and m.user_id=p_user_id); $$;
revoke all on function public.is_room_member(uuid,uuid) from public;
grant execute on function public.is_room_member(uuid,uuid) to authenticated;

drop policy if exists "Members read rooms" on public.game_rooms;
create policy "Members read rooms" on public.game_rooms for select to authenticated using (public.is_room_member(id,auth.uid()));
drop policy if exists "Members read room members" on public.room_members;
create policy "Members read room members" on public.room_members for select to authenticated using (public.is_room_member(room_id,auth.uid()));
drop policy if exists "Members read room game state" on public.room_game_state;
create policy "Members read room game state" on public.room_game_state for select to authenticated using (public.is_room_member(room_id,auth.uid()));
drop policy if exists "Members read room messages" on public.room_messages;
create policy "Members read room messages" on public.room_messages for select to authenticated using (public.is_room_member(room_id,auth.uid()));

create or replace function public.create_game_room(p_private boolean default true)
returns table(room_id uuid,room_code text)
language plpgsql security definer set search_path=public,pg_temp
as $$
declare me uuid:=auth.uid(); rid uuid; code text;
begin
  if me is null then raise exception 'Authentication required'; end if;
  if not exists(select 1 from public.profiles where id=me) then raise exception 'Profile required'; end if;
  if (select count(*) from public.game_rooms r join public.room_members m on m.room_id=r.id where m.user_id=me and r.status in ('waiting','playing'))>=5 then raise exception 'Room limit reached'; end if;
  rid:=gen_random_uuid(); code:=upper(substr(replace(gen_random_uuid()::text,'-',''),1,6));
  insert into public.game_rooms(id,room_code,host_id,game_slug,is_private) values(rid,code,me,'tic-tac-toe',coalesce(p_private,true));
  insert into public.room_members(room_id,user_id,player_number) values(rid,me,1);
  insert into public.room_game_state(room_id,current_turn) values(rid,me);
  return query select rid,code;
end;
$$;

create or replace function public.join_game_room(p_room_code text)
returns table(room_id uuid,room_code text)
language plpgsql security definer set search_path=public,pg_temp
as $$
declare me uuid:=auth.uid(); r public.game_rooms%rowtype; n integer;
begin
  if me is null then raise exception 'Authentication required'; end if;
  select r0.* into r from public.game_rooms r0 where r0.room_code=upper(btrim(coalesce(p_room_code,''))) and r0.status<>'closed' and r0.created_at>now()-interval '24 hours' for update;
  if not found then raise exception 'Room not found or no longer waiting'; end if;
  if exists(select 1 from public.room_members where room_members.room_id=r.id and user_id=me) then return query select r.id,r.room_code; return; end if;
  if r.status<>'waiting' then raise exception 'Room already started'; end if;
  select count(*) into n from public.room_members where room_members.room_id=r.id;
  if n>=2 then raise exception 'Room is full'; end if;
  if exists(select 1 from public.user_blocks b join public.room_members m on m.user_id=b.blocker_id where m.room_id=r.id and b.blocked_id=me)
    or exists(select 1 from public.user_blocks b join public.room_members m on m.user_id=b.blocked_id where m.room_id=r.id and b.blocker_id=me) then raise exception 'Room unavailable'; end if;
  insert into public.room_members(room_id,user_id,player_number) values(r.id,me,2);
  update public.game_rooms set status='playing',updated_at=now() where id=r.id;
  return query select r.id,r.room_code;
end;
$$;

create or replace function public.list_open_rooms()
returns table(room_id uuid,room_code text,host_name text,created_at timestamptz)
language plpgsql stable security definer set search_path=public,pg_temp
as $$
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  return query select r.id,r.room_code,p.display_name,r.created_at from public.game_rooms r join public.profiles p on p.id=r.host_id
  where r.status='waiting' and not r.is_private and r.created_at>now()-interval '24 hours'
    and not exists(select 1 from public.user_blocks b where (b.blocker_id=auth.uid() and b.blocked_id=r.host_id) or (b.blocker_id=r.host_id and b.blocked_id=auth.uid()))
  order by r.created_at desc limit 50;
end;
$$;

create or replace function public.get_room_snapshot(p_room_id uuid)
returns table(room_id uuid,room_code text,game_slug text,status text,host_id uuid,members jsonb,board integer[],current_turn uuid,winner_id uuid,is_draw boolean)
language plpgsql stable security definer set search_path=public,pg_temp
as $$
begin
  if auth.uid() is null or not public.is_room_member(p_room_id,auth.uid()) then raise exception 'Room access denied'; end if;
  return query select r.id,r.room_code,r.game_slug,r.status,r.host_id,
    coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'username',p.username,'display_name',p.display_name,'player_number',m.player_number,'online',m.last_seen_at>now()-interval '60 seconds') order by m.player_number)
      from public.room_members m join public.profiles p on p.id=m.user_id where m.room_id=r.id),'[]'::jsonb),
    s.board,s.current_turn,s.winner_id,s.is_draw
  from public.game_rooms r join public.room_game_state s on s.room_id=r.id where r.id=p_room_id;
end;
$$;

create or replace function public.ping_room(p_room_id uuid)
returns boolean language plpgsql security definer set search_path=public,pg_temp
as $$ begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  update public.room_members set last_seen_at=now() where room_id=p_room_id and user_id=auth.uid();
  if not found then raise exception 'Room access denied'; end if; return true;
end; $$;

create or replace function public.make_ttt_move(p_room_id uuid,p_cell integer)
returns boolean language plpgsql security definer set search_path=public,pg_temp
as $$
declare me uuid:=auth.uid(); mark integer; s public.room_game_state%rowtype; b integer[]; won boolean; tied boolean;
begin
  if me is null then raise exception 'Authentication required'; end if;
  if p_cell is null or p_cell not between 0 and 8 then raise exception 'Invalid cell'; end if;
  select player_number into mark from public.room_members where room_id=p_room_id and user_id=me;
  if not found then raise exception 'Room access denied'; end if;
  if not exists(select 1 from public.game_rooms where id=p_room_id and status='playing') then raise exception 'Game is not active'; end if;
  select * into s from public.room_game_state where room_id=p_room_id for update;
  if not found or s.current_turn<>me then raise exception 'Not your turn'; end if;
  if s.board[p_cell+1]<>0 then raise exception 'Cell is occupied'; end if;
  b:=s.board; b[p_cell+1]:=mark;
  won:=(b[1]=mark and b[2]=mark and b[3]=mark) or (b[4]=mark and b[5]=mark and b[6]=mark) or (b[7]=mark and b[8]=mark and b[9]=mark)
    or (b[1]=mark and b[4]=mark and b[7]=mark) or (b[2]=mark and b[5]=mark and b[8]=mark) or (b[3]=mark and b[6]=mark and b[9]=mark)
    or (b[1]=mark and b[5]=mark and b[9]=mark) or (b[3]=mark and b[5]=mark and b[7]=mark);
  tied:=not won and not (0=any(b));
  update public.room_game_state set board=b,winner_id=case when won then me else null end,is_draw=tied,
    current_turn=case when won or tied then null else (select user_id from public.room_members where room_id=p_room_id and player_number<>mark limit 1) end,updated_at=now() where room_id=p_room_id;
  if won or tied then update public.game_rooms set status='finished',updated_at=now() where id=p_room_id; end if;
  return true;
end;
$$;

create or replace function public.send_room_message(p_room_id uuid,p_body text)
returns uuid language plpgsql security definer set search_path=public,pg_temp
as $$ declare me uuid:=auth.uid(); mid uuid; begin
  if me is null or not public.is_room_member(p_room_id,me) then raise exception 'Room access denied'; end if;
  if char_length(btrim(coalesce(p_body,''))) not between 1 and 500 then raise exception 'Message must be 1–500 characters'; end if;
  if (select count(*) from public.room_messages m where m.room_id=p_room_id and m.sender_id=me and m.created_at>now()-interval '1 minute')>=12 then raise exception 'Chat rate limit reached'; end if;
  insert into public.room_messages(room_id,sender_id,body) values(p_room_id,me,btrim(p_body)) returning id into mid; return mid;
end; $$;

create or replace function public.leave_game_room(p_room_id uuid)
returns boolean language plpgsql security definer set search_path=public,pg_temp
as $$ declare me uuid:=auth.uid(); host uuid; begin
  if me is null then raise exception 'Authentication required'; end if;
  select host_id into host from public.game_rooms where id=p_room_id for update;
  if not found or not public.is_room_member(p_room_id,me) then raise exception 'Room access denied'; end if;
  if host=me then update public.game_rooms set status='closed',updated_at=now() where id=p_room_id; delete from public.room_members where room_id=p_room_id;
  else delete from public.room_members where room_id=p_room_id and user_id=me; update public.game_rooms set status='waiting',updated_at=now() where id=p_room_id;
    update public.room_game_state set board=array[0,0,0,0,0,0,0,0,0],current_turn=host,winner_id=null,is_draw=false,updated_at=now() where room_id=p_room_id;
  end if; return true;
end; $$;

revoke all on function public.create_game_room(boolean) from public;
revoke all on function public.join_game_room(text) from public;
revoke all on function public.list_open_rooms() from public;
revoke all on function public.get_room_snapshot(uuid) from public;
revoke all on function public.ping_room(uuid) from public;
revoke all on function public.make_ttt_move(uuid,integer) from public;
revoke all on function public.send_room_message(uuid,text) from public;
revoke all on function public.leave_game_room(uuid) from public;
grant execute on function public.create_game_room(boolean) to authenticated;
grant execute on function public.join_game_room(text) to authenticated;
grant execute on function public.list_open_rooms() to authenticated;
grant execute on function public.get_room_snapshot(uuid) to authenticated;
grant execute on function public.ping_room(uuid) to authenticated;
grant execute on function public.make_ttt_move(uuid,integer) to authenticated;
grant execute on function public.send_room_message(uuid,text) to authenticated;
grant execute on function public.leave_game_room(uuid) to authenticated;

do $$ begin alter publication supabase_realtime add table public.game_rooms; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.room_members; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.room_game_state; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.room_messages; exception when duplicate_object then null; end $$;
