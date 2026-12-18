-- Run only on Supabase. App data stays behind the Next.js server.
alter table hub.admin_users add constraint auth_owner foreign key(id) references auth.users(id) on delete cascade;
revoke all on schema hub from anon, authenticated;
revoke all on all tables in schema hub from anon, authenticated;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('business-images','business-images',true,5000000,array['image/webp']);
-- Public reads by object URL. Only the server secret can upload.
