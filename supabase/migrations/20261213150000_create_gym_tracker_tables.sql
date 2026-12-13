-- Applied to the "gym-tracker" Supabase project on 2026-12-13 as "create_gym_tracker_tables".
-- Kept here as the record of the schema.

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- A workout is edited as one document; its exercises and sets live in a JSON array.
create table public.workouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null default '',
  date date not null default current_date,
  notes text not null default '',
  timer_elapsed_ms bigint not null default 0 check (timer_elapsed_ms >= 0),
  timer_started_at timestamptz,
  exercises jsonb not null default '[]'::jsonb check (jsonb_typeof(exercises) = 'array'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index workouts_user_date_idx on public.workouts (user_id, date desc);
create trigger workouts_set_updated_at before update on public.workouts
  for each row execute function public.set_updated_at();

create table public.user_settings (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  unit text not null default 'kg' check (unit in ('kg', 'lb')),
  rest_seconds integer not null default 90 check (rest_seconds between 5 and 3600),
  updated_at timestamptz not null default now()
);
create trigger user_settings_set_updated_at before update on public.user_settings
  for each row execute function public.set_updated_at();

create table public.cart_items (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  session_id text not null,
  class_id text not null,
  date date not null,
  time text not null check (time ~ '^\d{2}:\d{2}$'),
  coach text not null default '',
  added_at timestamptz not null default now(),
  primary key (user_id, session_id)
);

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  session_id text not null,
  class_id text not null,
  date date not null,
  time text not null check (time ~ '^\d{2}:\d{2}$'),
  coach text not null default '',
  price numeric(10, 2) not null default 0 check (price >= 0),
  attendee_name text not null,
  attendee_email text not null,
  booked_at timestamptz not null default now(),
  unique (user_id, session_id)
);

-- Row level security: every row belongs to one signed-in user.
alter table public.workouts enable row level security;
alter table public.user_settings enable row level security;
alter table public.cart_items enable row level security;
alter table public.bookings enable row level security;

create policy "Own workouts: select" on public.workouts for select to authenticated using ((select auth.uid()) = user_id);
create policy "Own workouts: insert" on public.workouts for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Own workouts: update" on public.workouts for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Own workouts: delete" on public.workouts for delete to authenticated using ((select auth.uid()) = user_id);

create policy "Own settings: select" on public.user_settings for select to authenticated using ((select auth.uid()) = user_id);
create policy "Own settings: insert" on public.user_settings for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Own settings: update" on public.user_settings for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Own settings: delete" on public.user_settings for delete to authenticated using ((select auth.uid()) = user_id);

create policy "Own cart: select" on public.cart_items for select to authenticated using ((select auth.uid()) = user_id);
create policy "Own cart: insert" on public.cart_items for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Own cart: update" on public.cart_items for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Own cart: delete" on public.cart_items for delete to authenticated using ((select auth.uid()) = user_id);

create policy "Own bookings: select" on public.bookings for select to authenticated using ((select auth.uid()) = user_id);
create policy "Own bookings: insert" on public.bookings for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Own bookings: delete" on public.bookings for delete to authenticated using ((select auth.uid()) = user_id);
