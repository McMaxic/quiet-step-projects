-- Read-only administrator dashboard with server-side authorization.
-- Assign the first admin only from the Supabase SQL Editor after verifying the account.

create table if not exists public.user_roles (
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('admin')),
  granted_at timestamptz not null default now(),
  granted_by uuid references auth.users(id) on delete set null,
  primary key (user_id, role)
);
alter table public.user_roles enable row level security;
revoke all on public.user_roles from anon, authenticated;

create or replace function public.is_project_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select auth.uid() is not null and exists (
    select 1 from public.user_roles r where r.user_id = auth.uid() and r.role = 'admin'
  );
$$;
revoke all on function public.is_project_admin() from public;
grant execute on function public.is_project_admin() to authenticated;

create or replace function public.admin_dashboard_stats()
returns table (total_users bigint, total_friendships bigint, pending_requests bigint, blocked_pairs bigint)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_project_admin() then raise exception 'Administrator access required'; end if;
  return query
    select
      (select count(*) from public.profiles),
      (select count(*) from public.friendships),
      (select count(*) from public.friend_requests where status = 'pending'),
      (select count(*) from public.user_blocks);
end;
$$;

create or replace function public.admin_list_users(p_search text default '', p_limit integer default 50, p_offset integer default 0)
returns table (user_id uuid, username text, display_name text, joined_at timestamptz, is_admin boolean)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare q text;
begin
  if not public.is_project_admin() then raise exception 'Administrator access required'; end if;
  q := lower(regexp_replace(btrim(coalesce(p_search, '')), '[^a-z0-9_ ]', '', 'g'));
  return query
    select p.id, p.username, p.display_name, p.created_at,
           exists (select 1 from public.user_roles r where r.user_id = p.id and r.role = 'admin')
    from public.profiles p
    where q = '' or p.username like q || '%' or lower(p.display_name) like q || '%'
    order by p.created_at desc
    limit greatest(1, least(coalesce(p_limit, 50), 100))
    offset greatest(0, coalesce(p_offset, 0));
end;
$$;

revoke all on function public.admin_dashboard_stats() from public;
revoke all on function public.admin_list_users(text, integer, integer) from public;
grant execute on function public.admin_dashboard_stats() to authenticated;
grant execute on function public.admin_list_users(text, integer, integer) to authenticated;

comment on table public.user_roles is 'Server-side role grants. Never client-writable; bootstrap admins from the Supabase SQL Editor only.';
