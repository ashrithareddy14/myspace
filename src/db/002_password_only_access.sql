-- Remove the AAL2 requirement from MySpace data access.
-- This migration changes policies and the bucket visibility flag only.
-- It does not modify auth.users, the authorized email allowlist, or account credentials.

begin;

drop policy if exists myspace_owner_select on public.app_records;
drop policy if exists myspace_owner_insert on public.app_records;
drop policy if exists myspace_owner_update on public.app_records;
drop policy if exists myspace_owner_delete on public.app_records;

create policy myspace_owner_select on public.app_records
for select to authenticated
using (
  owner_id = (select auth.uid())
  and (select public.is_authorized_myspace_user())
);

create policy myspace_owner_insert on public.app_records
for insert to authenticated
with check (
  owner_id = (select auth.uid())
  and (select public.is_authorized_myspace_user())
);

create policy myspace_owner_update on public.app_records
for update to authenticated
using (
  owner_id = (select auth.uid())
  and (select public.is_authorized_myspace_user())
)
with check (
  owner_id = (select auth.uid())
  and (select public.is_authorized_myspace_user())
);

create policy myspace_owner_delete on public.app_records
for delete to authenticated
using (
  owner_id = (select auth.uid())
  and (select public.is_authorized_myspace_user())
);

drop policy if exists myspace_storage_read on storage.objects;
drop policy if exists myspace_storage_insert on storage.objects;
drop policy if exists myspace_storage_update on storage.objects;
drop policy if exists myspace_storage_delete on storage.objects;

create policy myspace_storage_read on storage.objects
for select to authenticated
using (
  bucket_id = 'myspace-private'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and (select public.is_authorized_myspace_user())
);

create policy myspace_storage_insert on storage.objects
for insert to authenticated
with check (
  bucket_id = 'myspace-private'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and (select public.is_authorized_myspace_user())
);

create policy myspace_storage_update on storage.objects
for update to authenticated
using (
  bucket_id = 'myspace-private'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and (select public.is_authorized_myspace_user())
)
with check (
  bucket_id = 'myspace-private'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and (select public.is_authorized_myspace_user())
);

create policy myspace_storage_delete on storage.objects
for delete to authenticated
using (
  bucket_id = 'myspace-private'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and (select public.is_authorized_myspace_user())
);

-- Keep the existing bucket and its contents, but explicitly ensure it is private.
do $$
begin
  update storage.buckets
  set public = false
  where id = 'myspace-private';

  if not found then
    raise exception 'Expected existing storage bucket myspace-private was not found.';
  end if;
end;
$$;

commit;
