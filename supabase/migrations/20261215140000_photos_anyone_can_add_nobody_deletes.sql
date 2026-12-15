-- Photos bucket access, for now:
--   * Anyone (signed in or not) can add images, into the uploads/ folder only.
--   * Nobody can delete or replace a photo through the website or the API;
--     only the project owner can, from the Supabase dashboard.
--   * Images only (no SVG), up to 5 MB. The bucket enforces this itself,
--     and the /photos page checks first so it can say no politely.

update storage.buckets
set file_size_limit = 5242880,
    allowed_mime_types = array['image/jpeg','image/png','image/webp','image/gif','image/avif','image/heic','image/heif']
where id = 'photos';

drop policy if exists "Own photos: insert" on storage.objects;
drop policy if exists "Own photos: update" on storage.objects;
drop policy if exists "Own photos: delete" on storage.objects;

create policy "Photos: anyone can add" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = 'uploads');
