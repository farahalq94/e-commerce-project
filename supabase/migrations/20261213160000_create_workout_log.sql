-- Applied to the "gym-tracker" Supabase project on 2026-12-13 as "create_workout_log".
-- One row = one exercise done on one day.
create table public.workout_log (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  workout_date date not null,
  exercise text not null,
  muscle_group text not null,
  sets integer not null check (sets > 0),
  reps integer not null check (reps > 0),
  weight_kg numeric(6, 2) not null default 0 check (weight_kg >= 0),
  is_bodyweight boolean not null default false
);

comment on table public.workout_log is 'One row per exercise logged on a given day.';

-- Locked to the Supabase dashboard and SQL; the app does not read this table.
alter table public.workout_log enable row level security;
