-- Direct messages and in-app social notifications. No email, tokens or passwords are stored here.
-- Apply after migrations 001-005.

create table if not exists public.direct_messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 2000),
  created_at timestamptz not null default now(),
  constraint direct_messages_not_self check (sender_id <> recipient_id)
);
create index if not exists direct_messages_pair_time_idx on public.direct_messages (least(sender_id,recipient_id),greatest(sender_id,recipient_id),created_at desc);

create table if not exists public.user_notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  kind text not null check (kind in ('friend_request','friend_accepted','direct_message')),
  entity_id uuid,
  body text not null check (char_length(body) between 1 and 160),
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index if not exists user_notifications_recipient_time_idx on public.user_notifications (recipient_id,created_at desc);

alter table public.direct_messages enable row level security;
alter table public.user_notifications enable row level security;
revoke all on public.direct_messages,public.user_notifications from anon,authenticated;
grant select on public.direct_messages,public.user_notifications to authenticated;

create or replace function public.can_direct_message(p_user_a uuid,p_user_b uuid)
returns boolean language sql stable security definer set search_path=public,pg_temp
as $$
  select auth.uid() is not null
    and auth.uid() in (p_user_a,p_user_b)
    and p_user_a <> p_user_b
    and exists(select 1 from public.friendships f where f.user_low=least(p_user_a,p_user_b) and f.user_high=greatest(p_user_a,p_user_b))
    and not exists(select 1 from public.user_blocks b where (b.blocker_id=p_user_a and b.blocked_id=p_user_b) or (b.blocker_id=p_user_b and b.blocked_id=p_user_a));
$$;
revoke all on function public.can_direct_message(uuid,uuid) from public;
grant execute on function public.can_direct_message(uuid,uuid) to authenticated;

drop policy if exists "Friends read direct messages" on public.direct_messages;
create policy "Friends read direct messages" on public.direct_messages for select to authenticated
  using ((sender_id=auth.uid() or recipient_id=auth.uid()) and public.can_direct_message(sender_id,recipient_id));
drop policy if exists "Users read own notifications" on public.user_notifications;
create policy "Users read own notifications" on public.user_notifications for select to authenticated using (recipient_id=auth.uid());

create or replace function public.send_direct_message(p_recipient_id uuid,p_body text)
returns uuid language plpgsql security definer set search_path=public,pg_temp
as $$
declare me uuid:=auth.uid(); message_id uuid; clean_body text:=btrim(coalesce(p_body,''));
begin
  if me is null then raise exception 'Authentication required'; end if;
  if p_recipient_id is null or p_recipient_id=me or not public.can_direct_message(me,p_recipient_id) then raise exception 'Direct message unavailable'; end if;
  if char_length(clean_body) not between 1 and 2000 then raise exception 'Message must be 1–2000 characters'; end if;
  if (select count(*) from public.direct_messages d where d.sender_id=me and d.created_at>now()-interval '1 minute')>=20 then raise exception 'Message rate limit reached'; end if;
  insert into public.direct_messages(sender_id,recipient_id,body) values(me,p_recipient_id,clean_body) returning id into message_id;
  insert into public.user_notifications(recipient_id,actor_id,kind,entity_id,body)
  values(p_recipient_id,me,'direct_message',message_id,'Новое личное сообщение');
  return message_id;
end;
$$;

create or replace function public.list_notifications(p_limit integer default 50)
returns table(notification_id uuid,actor_id uuid,actor_name text,actor_username text,kind text,entity_id uuid,body text,created_at timestamptz,read_at timestamptz)
language plpgsql stable security definer set search_path=public,pg_temp
as $$
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  return query select n.id,n.actor_id,p.display_name,p.username,n.kind,n.entity_id,n.body,n.created_at,n.read_at
  from public.user_notifications n left join public.profiles p on p.id=n.actor_id
  where n.recipient_id=auth.uid() order by n.created_at desc limit greatest(1,least(coalesce(p_limit,50),100));
end;
$$;

create or replace function public.mark_notification_read(p_notification_id uuid)
returns boolean language plpgsql security definer set search_path=public,pg_temp
as $$ begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  update public.user_notifications set read_at=coalesce(read_at,now()) where id=p_notification_id and recipient_id=auth.uid();
  return found;
end; $$;

create or replace function public.notify_friend_request_created()
returns trigger language plpgsql security definer set search_path=public,pg_temp
as $$ begin
  insert into public.user_notifications(recipient_id,actor_id,kind,entity_id,body)
  values(new.recipient_id,new.sender_id,'friend_request',new.id,'Новая заявка в друзья');
  return new;
end; $$;
revoke all on function public.notify_friend_request_created() from public,anon,authenticated;
drop trigger if exists friend_request_notification on public.friend_requests;
create trigger friend_request_notification after insert on public.friend_requests for each row execute function public.notify_friend_request_created();

create or replace function public.notify_friend_request_accepted()
returns trigger language plpgsql security definer set search_path=public,pg_temp
as $$ begin
  if old.status is distinct from new.status and new.status='accepted' then
    insert into public.user_notifications(recipient_id,actor_id,kind,entity_id,body)
    values(new.sender_id,new.recipient_id,'friend_accepted',new.id,'Заявка в друзья принята');
  end if;
  return new;
end; $$;
revoke all on function public.notify_friend_request_accepted() from public,anon,authenticated;
drop trigger if exists friend_accepted_notification on public.friend_requests;
create trigger friend_accepted_notification after update on public.friend_requests for each row execute function public.notify_friend_request_accepted();

revoke all on function public.send_direct_message(uuid,text) from public;
revoke all on function public.list_notifications(integer) from public;
revoke all on function public.mark_notification_read(uuid) from public;
grant execute on function public.send_direct_message(uuid,text) to authenticated;
grant execute on function public.list_notifications(integer) to authenticated;
grant execute on function public.mark_notification_read(uuid) to authenticated;

do $$ begin alter publication supabase_realtime add table public.direct_messages; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.user_notifications; exception when duplicate_object then null; end $$;
