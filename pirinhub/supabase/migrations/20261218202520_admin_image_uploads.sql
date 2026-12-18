-- Only a confirmed administrator may create a new image. The bucket remains
-- readable by public URL. No list, overwrite or delete rights are granted.
create function hub.may_upload_image() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from hub.admin_users where id = (select auth.uid())
  );
$$;
revoke all on function hub.may_upload_image() from public, anon, authenticated;
grant execute on function hub.may_upload_image() to authenticated;

create policy admin_image_uploads on storage.objects
for insert to authenticated
with check (
  bucket_id = 'business-images'
  and name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}[.]webp$'
  and (select hub.may_upload_image())
);
