-- One row per AI workout routine request, used to cap spending on OpenRouter.
-- Only the workout-routine Edge Function (service role) reads or writes it.
create table public.ai_routine_requests (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  model text not null,
  ok boolean not null default false
);
create index ai_routine_requests_user_time_idx on public.ai_routine_requests (user_id, created_at desc);
create index ai_routine_requests_time_idx on public.ai_routine_requests (created_at desc);

alter table public.ai_routine_requests enable row level security;
revoke all on public.ai_routine_requests from anon, authenticated;
