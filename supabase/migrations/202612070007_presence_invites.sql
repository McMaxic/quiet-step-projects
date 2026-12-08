-- Friend presence and server-validated room invitations.
-- Apply after migrations 001-006.

create table if not exists public.user_presence (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  last_seen_at timestamptz not null default now()
);
alter table public.user_presence enable row level security;
revoke all on public.user_presence from anon,authenticated;

create or replace function public.heartbeat_presence()
returns boolean language plpgsql security definer set search_path=public,pg_temp
as $$
declare me uuid:=auth.uid();
begin
  if me is null then raise exception 'Authentication required'; end if;
  insert into public.user_presence(user_id,last_seen_at) values(me,now())
  on conflict(user_id) do update set last_seen_at=now()
  where public.user_presence.last_seen_at<now()-interval '15 seconds';
  return true;
end;
$$;

create or replace function public.list_friend_presence()
returns table(user_id uuid,username text,display_name text,is_online boolean)
language plpgsql stable security definer set search_path=public,pg_temp
as $$
declare me uuid:=auth.uid();
begin
  if me is null then raise exception 'Authentication required'; end if;
  return query
    select p.id,p.username,p.display_name,coalesce(up.last_seen_at>now()-interval '75 seconds',false)
    from public.friendships f
    join public.profiles p on p.id=case when f.user_low=me then f.user_high else f.user_low end
    left join public.user_presence up on up.user_id=p.id
    where f.user_low=me or f.user_high=me
    order by p.username;
end;
$$;

create table if not exists public.room_invitations (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.game_rooms(id) on delete cascade,
  inviter_id uuid not null references public.profiles(id) on delete cascade,
  invitee_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check(status in ('pending','accepted','declined')),
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  check(inviter_id<>invitee_id)
);
create unique index if not exists room_invitations_pending_unique on public.room_invitations(room_id,invitee_id) where status='pending';
create index if not exists room_invitations_invitee_idx on public.room_invitations(invitee_id,created_at desc) where status='pending';
alter table public.room_invitations enable row level security;
revoke all on public.room_invitations from anon,authenticated;
grant select on public.room_invitations to authenticated;
drop policy if exists "Invite participants can read invitations" on public.room_invitations;
create policy "Invite participants can read invitations" on public.room_invitations for select to authenticated
  using(auth.uid()=inviter_id or auth.uid()=invitee_id);

alter table public.user_notifications drop constraint if exists user_notifications_kind_check;
alter table public.user_notifications add constraint user_notifications_kind_check
  check(kind in ('friend_request','friend_accepted','direct_message','room_invite'));

create or replace function public.invite_friend_to_room(p_room_id uuid,p_friend_id uuid)
returns uuid language plpgsql security definer set search_path=public,pg_temp
as $$
declare me uuid:=auth.uid(); inv_id uuid; room_code text; room_status text; member_count integer;
begin
  if me is null then raise exception 'Authentication required'; end if;
  if p_friend_id is null or p_friend_id=me then raise exception 'Invalid friend'; end if;
  if not public.is_room_member(p_room_id,me) then raise exception 'Room access denied'; end if;
  if not exists(select 1 from public.friendships f where f.user_low=least(me,p_friend_id) and f.user_high=greatest(me,p_friend_id)) then raise exception 'You can invite friends only'; end if;
  if exists(select 1 from public.user_blocks b where (b.blocker_id=me and b.blocked_id=p_friend_id) or (b.blocker_id=p_friend_id and b.blocked_id=me)) then raise exception 'Invitation unavailable'; end if;
  select r.room_code,r.status into room_code,room_status from public.game_rooms r where r.id=p_room_id for update;
  if not found then raise exception 'Room not found'; end if;
  if room_status<>'waiting' then raise exception 'Room is not accepting players'; end if;
  select count(*) into member_count from public.room_members where room_id=p_room_id;
  if member_count>=2 then raise exception 'Room is full'; end if;
  if exists(select 1 from public.room_members where room_id=p_room_id and user_id=p_friend_id) then raise exception 'Player is already in this room'; end if;
  if (select count(*) from public.room_invitations i where i.inviter_id=me and i.created_at>now()-interval '1 hour')>=20 then raise exception 'Invite rate limit reached'; end if;
  insert into public.room_invitations(room_id,inviter_id,invitee_id) values(p_room_id,me,p_friend_id) returning id into inv_id;
  insert into public.user_notifications(recipient_id,actor_id,kind,entity_id,body) values(p_friend_id,me,'room_invite',inv_id,'Тебя пригласили в игровую комнату');
  return inv_id;
end;
$$;

create or replace function public.list_room_invitations()
returns table(invitation_id uuid,room_id uuid,room_code text,game_slug text,inviter_id uuid,inviter_name text,inviter_username text,created_at timestamptz)
language plpgsql stable security definer set search_path=public,pg_temp
as $$
declare me uuid:=auth.uid();
begin
  if me is null then raise exception 'Authentication required'; end if;
  return query select i.id,r.id,r.room_code,r.game_slug,p.id,p.display_name,p.username,i.created_at
  from public.room_invitations i join public.game_rooms r on r.id=i.room_id join public.profiles p on p.id=i.inviter_id
  where i.invitee_id=me and i.status='pending' and r.status='waiting' and r.created_at>now()-interval '24 hours'
    and not exists(select 1 from public.user_blocks b where (b.blocker_id=me and b.blocked_id=i.inviter_id) or (b.blocker_id=i.inviter_id and b.blocked_id=me))
  order by i.created_at desc;
end;
$$;

create or replace function public.accept_room_invitation(p_invitation_id uuid)
returns table(room_id uuid,room_code text)
language plpgsql security definer set search_path=public,pg_temp
as $$
declare me uuid:=auth.uid(); inv public.room_invitations%rowtype; code text;
begin
  if me is null then raise exception 'Authentication required'; end if;
  select * into inv from public.room_invitations where id=p_invitation_id for update;
  if not found or inv.invitee_id<>me or inv.status<>'pending' then raise exception 'Invitation not found'; end if;
  select r.room_code into code from public.game_rooms r where r.id=inv.room_id and r.status='waiting';
  if not found then raise exception 'Room is no longer available'; end if;
  perform 1 from public.join_game_room(code);
  update public.room_invitations set status='accepted',responded_at=now() where id=inv.id;
  return query select inv.room_id,code;
end;
$$;

create or replace function public.decline_room_invitation(p_invitation_id uuid)
returns boolean language plpgsql security definer set search_path=public,pg_temp
as $$
declare me uuid:=auth.uid();
begin
  if me is null then raise exception 'Authentication required'; end if;
  update public.room_invitations set status='declined',responded_at=now()
  where id=p_invitation_id and invitee_id=me and status='pending';
  if not found then raise exception 'Invitation not found'; end if;
  return true;
end;
$$;

revoke all on function public.heartbeat_presence() from public;
revoke all on function public.list_friend_presence() from public;
revoke all on function public.invite_friend_to_room(uuid,uuid) from public;
revoke all on function public.list_room_invitations() from public;
revoke all on function public.accept_room_invitation(uuid) from public;
revoke all on function public.decline_room_invitation(uuid) from public;
grant execute on function public.heartbeat_presence() to authenticated;
grant execute on function public.list_friend_presence() to authenticated;
grant execute on function public.invite_friend_to_room(uuid,uuid) to authenticated;
grant execute on function public.list_room_invitations() to authenticated;
grant execute on function public.accept_room_invitation(uuid) to authenticated;
grant execute on function public.decline_room_invitation(uuid) to authenticated;
