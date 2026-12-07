-- Тихий ход: friend requests, relationships and blocking.
-- Apply only after 202612070001_profiles.sql.

-- Keep profile rows private except to their owner. All user lookup and friend display
-- is performed by bounded SECURITY DEFINER RPCs below (no emails are returned).
drop policy if exists "Profiles are publicly readable" on public.profiles;
drop policy if exists "Users read own profile" on public.profiles;
create policy "Users read own profile"
  on public.profiles for select to authenticated
  using (auth.uid() = id);
revoke select on public.profiles from anon;
grant select on public.profiles to authenticated;

create table if not exists public.friend_requests (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  constraint friend_requests_not_self check (sender_id <> recipient_id)
);
create index if not exists friend_requests_recipient_pending_idx
  on public.friend_requests (recipient_id, created_at desc) where status = 'pending';
create index if not exists friend_requests_sender_pending_idx
  on public.friend_requests (sender_id, created_at desc) where status = 'pending';
create unique index if not exists friend_requests_one_pending_pair_idx
  on public.friend_requests (least(sender_id, recipient_id), greatest(sender_id, recipient_id))
  where status = 'pending';

create table if not exists public.friendships (
  user_low uuid not null references public.profiles(id) on delete cascade,
  user_high uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint friendships_canonical_pair check (user_low < user_high),
  primary key (user_low, user_high)
);
create index if not exists friendships_user_high_idx on public.friendships (user_high, user_low);

create table if not exists public.user_blocks (
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint user_blocks_not_self check (blocker_id <> blocked_id),
  primary key (blocker_id, blocked_id)
);

alter table public.friend_requests enable row level security;
alter table public.friendships enable row level security;
alter table public.user_blocks enable row level security;

drop policy if exists "Participants read friend requests" on public.friend_requests;
create policy "Participants read friend requests"
  on public.friend_requests for select to authenticated
  using (auth.uid() = sender_id or auth.uid() = recipient_id);

drop policy if exists "Friends read their relationship" on public.friendships;
create policy "Friends read their relationship"
  on public.friendships for select to authenticated
  using (auth.uid() = user_low or auth.uid() = user_high);

drop policy if exists "Users read blocks they created" on public.user_blocks;
create policy "Users read blocks they created"
  on public.user_blocks for select to authenticated
  using (auth.uid() = blocker_id);

revoke all on public.friend_requests, public.friendships, public.user_blocks from anon, authenticated;
grant select on public.friend_requests, public.friendships, public.user_blocks to authenticated;

create or replace function public.is_username_available(p_username text)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce(p_username ~ '^[a-z0-9_]{3,24}$', false)
    and not exists (select 1 from public.profiles p where p.username = p_username);
$$;
revoke all on function public.is_username_available(text) from public;
grant execute on function public.is_username_available(text) to anon, authenticated;

create or replace function public.search_profiles(p_query text)
returns table (id uuid, username text, display_name text, avatar_url text)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare q text;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  q := lower(regexp_replace(btrim(coalesce(p_query, '')), '[^a-z0-9_]', '', 'g'));
  if char_length(q) < 3 then return; end if;
  return query
    select p.id, p.username, p.display_name, p.avatar_url
    from public.profiles p
    where p.id <> auth.uid()
      and p.username like (q || '%')
      and not exists (
        select 1 from public.user_blocks b
        where (b.blocker_id = auth.uid() and b.blocked_id = p.id)
           or (b.blocker_id = p.id and b.blocked_id = auth.uid())
      )
    order by p.username
    limit 10;
end;
$$;

create or replace function public.list_friends()
returns table (id uuid, username text, display_name text, avatar_url text, became_friends_at timestamptz)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select p.id, p.username, p.display_name, p.avatar_url, f.created_at
  from public.friendships f
  join public.profiles p on p.id = case when f.user_low = auth.uid() then f.user_high else f.user_low end
  where auth.uid() = f.user_low or auth.uid() = f.user_high
  order by p.username;
$$;

create or replace function public.list_friend_requests()
returns table (
  request_id uuid, sender_id uuid, recipient_id uuid, direction text,
  created_at timestamptz, other_user_id uuid, username text, display_name text, avatar_url text
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select r.id, r.sender_id, r.recipient_id,
         case when r.recipient_id = auth.uid() then 'incoming' else 'outgoing' end,
         r.created_at,
         case when r.sender_id = auth.uid() then r.recipient_id else r.sender_id end,
         p.username, p.display_name, p.avatar_url
  from public.friend_requests r
  join public.profiles p on p.id = case when r.sender_id = auth.uid() then r.recipient_id else r.sender_id end
  where r.status = 'pending' and (r.sender_id = auth.uid() or r.recipient_id = auth.uid())
    and not exists (
      select 1 from public.user_blocks b
      where (b.blocker_id = auth.uid() and b.blocked_id = p.id)
         or (b.blocker_id = p.id and b.blocked_id = auth.uid())
    )
  order by r.created_at desc;
$$;

create or replace function public.list_blocked_users()
returns table (id uuid, username text, display_name text)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select p.id, p.username, p.display_name
  from public.user_blocks b join public.profiles p on p.id = b.blocked_id
  where b.blocker_id = auth.uid()
  order by p.username;
$$;

create or replace function public.send_friend_request(p_target_user_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare me uuid := auth.uid(); request_id uuid;
begin
  if me is null then raise exception 'Authentication required'; end if;
  if p_target_user_id is null or p_target_user_id = me then raise exception 'Invalid friend target'; end if;
  if not exists (select 1 from public.profiles where id = p_target_user_id) then raise exception 'User not found'; end if;
  if exists (
    select 1 from public.user_blocks b
    where (b.blocker_id = me and b.blocked_id = p_target_user_id)
       or (b.blocker_id = p_target_user_id and b.blocked_id = me)
  ) then raise exception 'Friend request unavailable'; end if;
  if exists (
    select 1 from public.friendships f
    where f.user_low = least(me, p_target_user_id) and f.user_high = greatest(me, p_target_user_id)
  ) then raise exception 'Already friends'; end if;
  if exists (
    select 1 from public.friend_requests r
    where r.status = 'pending'
      and least(r.sender_id, r.recipient_id) = least(me, p_target_user_id)
      and greatest(r.sender_id, r.recipient_id) = greatest(me, p_target_user_id)
  ) then raise exception 'A pending request already exists'; end if;
  if (select count(*) from public.friend_requests r
      where r.sender_id = me and r.created_at > now() - interval '1 hour') >= 20
    then raise exception 'Friend request rate limit reached'; end if;
  insert into public.friend_requests (sender_id, recipient_id)
  values (me, p_target_user_id) returning id into request_id;
  return request_id;
end;
$$;

create or replace function public.respond_friend_request(p_request_id uuid, p_accept boolean)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare me uuid := auth.uid(); req public.friend_requests%rowtype;
begin
  if me is null then raise exception 'Authentication required'; end if;
  select * into req from public.friend_requests where id = p_request_id for update;
  if not found or req.recipient_id <> me or req.status <> 'pending' then
    raise exception 'Friend request not found';
  end if;
  if p_accept and exists (
    select 1 from public.user_blocks b
    where (b.blocker_id = me and b.blocked_id = req.sender_id)
       or (b.blocker_id = req.sender_id and b.blocked_id = me)
  ) then raise exception 'Friend request unavailable'; end if;
  update public.friend_requests
    set status = case when p_accept then 'accepted' else 'declined' end,
        responded_at = now()
    where id = req.id;
  if p_accept then
    insert into public.friendships (user_low, user_high)
    values (least(me, req.sender_id), greatest(me, req.sender_id))
    on conflict do nothing;
  end if;
  return true;
end;
$$;

create or replace function public.remove_friend(p_friend_user_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Authentication required'; end if;
  if p_friend_user_id is null or p_friend_user_id = me then raise exception 'Invalid friend target'; end if;
  delete from public.friendships
  where user_low = least(me, p_friend_user_id) and user_high = greatest(me, p_friend_user_id);
  return found;
end;
$$;

create or replace function public.block_user(p_target_user_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Authentication required'; end if;
  if p_target_user_id is null or p_target_user_id = me then raise exception 'Invalid block target'; end if;
  if not exists (select 1 from public.profiles where id = p_target_user_id) then raise exception 'User not found'; end if;
  insert into public.user_blocks (blocker_id, blocked_id) values (me, p_target_user_id) on conflict do nothing;
  delete from public.friendships
  where user_low = least(me, p_target_user_id) and user_high = greatest(me, p_target_user_id);
  update public.friend_requests
  set status = 'declined', responded_at = now()
  where status = 'pending'
    and least(sender_id, recipient_id) = least(me, p_target_user_id)
    and greatest(sender_id, recipient_id) = greatest(me, p_target_user_id);
  return true;
end;
$$;

create or replace function public.unblock_user(p_target_user_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Authentication required'; end if;
  delete from public.user_blocks where blocker_id = me and blocked_id = p_target_user_id;
  return found;
end;
$$;

revoke all on function public.search_profiles(text) from public;
revoke all on function public.list_friends() from public;
revoke all on function public.list_friend_requests() from public;
revoke all on function public.list_blocked_users() from public;
revoke all on function public.send_friend_request(uuid) from public;
revoke all on function public.respond_friend_request(uuid, boolean) from public;
revoke all on function public.remove_friend(uuid) from public;
revoke all on function public.block_user(uuid) from public;
revoke all on function public.unblock_user(uuid) from public;
grant execute on function public.search_profiles(text) to authenticated;
grant execute on function public.list_friends() to authenticated;
grant execute on function public.list_friend_requests() to authenticated;
grant execute on function public.list_blocked_users() to authenticated;
grant execute on function public.send_friend_request(uuid) to authenticated;
grant execute on function public.respond_friend_request(uuid, boolean) to authenticated;
grant execute on function public.remove_friend(uuid) to authenticated;
grant execute on function public.block_user(uuid) to authenticated;
grant execute on function public.unblock_user(uuid) to authenticated;

comment on table public.friend_requests is 'Friendship requests; mutations are restricted to authenticated RPCs.';
comment on table public.friendships is 'Accepted friend pairs stored in canonical UUID order.';
comment on table public.user_blocks is 'User blocks; visible only to the blocker.';
