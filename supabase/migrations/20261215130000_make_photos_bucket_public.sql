-- Make the photos bucket public: anyone with a photo's link can view it.
-- Uploading, replacing, deleting and listing are still limited to each user's own folder.
update storage.buckets set public = true where id = 'photos';
