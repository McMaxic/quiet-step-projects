-- Тихий ход: private account profiles. Auth emails/passwords remain in auth.users.
-- Apply in Supabase SQL Editor as the project owner. Do not expose a service-role key.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null,
  display_name text not null default 'Игрок',
  bio text not null default '',
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_username_format check (username = lower(username) and username ~ '^[a-z0-9_]{3,24}$'),
  constraint profiles_display_name_length check (char_length(display_name) between 1 and 32),
  constraint profiles_bio_length check (char_length(bio) <= 240),
  constraint profiles_avatar_https check (avatar_url is null or avatar_url ~ '^https://[^[:space:]]+$')
);

create unique index if not exists profiles_username_unique on public.profiles (username);
create index if not exists profiles_display_name_search on public.profiles using btree (lower(display_name));

alter table public.profiles enable row level security;

drop policy if exists "Profiles are publicly readable" on public.profiles;
create policy "Profiles are publicly readable"
  on public.profiles for select
  using (true);

drop policy if exists "Users create their own profile" on public.profiles;
create policy "Users create their own profile"
  on public.profiles for insert to authenticated
  with check (auth.uid() = id);

drop policy if exists "Users update their own profile" on public.profiles;
create policy "Users update their own profile"
  on public.profiles for update to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

grant select on public.profiles to anon, authenticated;
grant insert, update on public.profiles to authenticated;
revoke delete on public.profiles from anon, authenticated;

create or replace function public.set_profile_updated_at()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

revoke all on function public.set_profile_updated_at() from public, anon, authenticated;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_profile_updated_at();

create or replace function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  wanted_username text;
  fallback_username text;
  wanted_display_name text;
begin
  wanted_username := lower(coalesce(new.raw_user_meta_data ->> 'username', ''));
  wanted_username := regexp_replace(wanted_username, '[^a-z0-9_]', '', 'g');
  fallback_username := 'player_' || substr(replace(new.id::text, '-', ''), 1, 16);
  if char_length(wanted_username) < 3 or char_length(wanted_username) > 24 then
    wanted_username := fallback_username;
  end if;

  wanted_display_name := btrim(coalesce(new.raw_user_meta_data ->> 'display_name', ''));
  if char_length(wanted_display_name) < 1 then
    wanted_display_name := 'Игрок';
  end if;
  wanted_display_name := left(wanted_display_name, 32);

  insert into public.profiles (id, username, display_name)
  values (new.id, wanted_username, wanted_display_name)
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function public.create_profile_for_new_user() from public, anon, authenticated;
drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
  after insert on auth.users
  for each row execute function public.create_profile_for_new_user();

-- Backfill profiles for Auth users that existed before this migration was applied.
insert into public.profiles (id, username, display_name)
select u.id,
       'player_' || substr(replace(u.id::text, '-', ''), 1, 16),
       left(coalesce(nullif(btrim(u.raw_user_meta_data ->> 'display_name'), ''), 'Игрок'), 32)
from auth.users as u
on conflict (id) do nothing;

comment on table public.profiles is 'Public game profile; never store email, passwords, access tokens, or private credentials here.';
