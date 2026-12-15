-- Optional photo for each logged exercise: a public link into the photos bucket.
alter table public.workout_log add column photo_url text
  check (photo_url is null or photo_url like 'https://gydgjfghefwavjdeedmr.supabase.co/storage/v1/object/public/photos/uploads/%');
comment on column public.workout_log.photo_url is 'Optional link to a photo in the photos bucket. Empty when the row has no photo.';

-- The website may read the log, and may only fill in photo_url.
revoke insert, update, delete, truncate on public.workout_log from anon, authenticated;
grant select on public.workout_log to anon, authenticated;
grant update (photo_url) on public.workout_log to anon, authenticated;

create policy "Workout log: anyone can read" on public.workout_log
  for select to anon, authenticated using (true);

-- A photo can be added once, while the row has none; it can't be changed or removed afterwards.
create policy "Workout log: add a photo once" on public.workout_log
  for update to anon, authenticated
  using (photo_url is null)
  with check (photo_url is not null);
