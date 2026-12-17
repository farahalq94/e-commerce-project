-- Roles: every account is a member; admins can see all members and bookings and change roles.
-- Applied 2026-12-17 as "add_roles_member_admin" and "roles_lock_down_helper_functions".
create type public.app_role as enum ('member', 'admin');

create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text not null default '',
  role public.app_role not null default 'member',
  created_at timestamptz not null default now(),
  role_changed_at timestamptz
);
comment on table public.profiles is 'One row per account: its role (member or admin).';

-- Is the signed-in user an admin? Lives in a private schema, outside the public API;
-- security definer so policies can call it without recursion.
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where user_id = (select auth.uid()) and role = 'admin'
  );
$$;
revoke all on function private.is_admin() from public, anon;
grant execute on function private.is_admin() to authenticated;

-- New sign-ups always start as members.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (user_id, email, role)
  values (new.id, coalesce(new.email, ''), 'member')
  on conflict (user_id) do nothing;
  return new;
end;
$$;
revoke all on function public.handle_new_user() from public, anon, authenticated;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Keep the copied email up to date if someone changes it.
create or replace function public.handle_user_email_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles set email = coalesce(new.email, '') where user_id = new.id;
  return new;
end;
$$;
revoke all on function public.handle_user_email_change() from public, anon, authenticated;
create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row execute function public.handle_user_email_change();

-- Never leave the gym without an admin, and stamp role changes.
create or replace function public.guard_role_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.role is distinct from old.role then
    new.role_changed_at = now();
    if old.role = 'admin' and new.role <> 'admin'
       and not exists (select 1 from public.profiles where role = 'admin' and user_id <> old.user_id) then
      raise exception 'There must always be at least one admin.' using errcode = 'P0001';
    end if;
  end if;
  return new;
end;
$$;
revoke all on function public.guard_role_change() from public, anon, authenticated;
create trigger profiles_guard_role_change
  before update on public.profiles
  for each row execute function public.guard_role_change();

-- Existing accounts: the first one becomes admin, the rest members.
insert into public.profiles (user_id, email, role, created_at)
select id, coalesce(email, ''),
       case when row_number() over (order by created_at) = 1 then 'admin'::public.app_role else 'member' end,
       created_at
from auth.users
on conflict (user_id) do nothing;

-- Access: see your own profile, admins see all; only admins change roles, and only the role.
alter table public.profiles enable row level security;
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (role) on public.profiles to authenticated;

create policy "Profiles: see own, admins see all" on public.profiles
  for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));

create policy "Profiles: admins change roles" on public.profiles
  for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

-- Admins can see every booking (members still see only their own).
create policy "Bookings: admins see all" on public.bookings
  for select to authenticated
  using ((select private.is_admin()));
