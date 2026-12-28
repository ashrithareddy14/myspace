-- Run in Supabase SQL Editor on a new, private project before creating your user.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;

create table if not exists private.authorized_account (
  singleton boolean primary key default true check (singleton),
  email text not null unique check (email = lower(trim(email))),
  created_at timestamptz not null default now()
);
revoke all on private.authorized_account from public, anon, authenticated;

create or replace function public.is_authorized_myspace_user()
returns boolean
language sql stable security definer
set search_path = pg_catalog, private, auth
as $$
  select exists (
    select 1 from private.authorized_account a
    where a.email = lower(coalesce(auth.jwt()->>'email', ''))
  );
$$;
revoke all on function public.is_authorized_myspace_user() from public, anon;
grant execute on function public.is_authorized_myspace_user() to authenticated;

-- Reject creation or email changes for all accounts except the one approved email.
create or replace function private.enforce_myspace_auth_allowlist()
returns trigger
language plpgsql security definer
set search_path = pg_catalog, private
as $$
begin
  if not exists (
    select 1 from private.authorized_account a
    where a.email = lower(coalesce(new.email, ''))
  ) then
    raise exception 'This MySpace instance is private and does not authorize this email.'
      using errcode = '42501';
  end if;
  return new;
end;
$$;
revoke all on function private.enforce_myspace_auth_allowlist() from public, anon, authenticated;
drop trigger if exists myspace_single_user_guard on auth.users;
create trigger myspace_single_user_guard
before insert or update of email on auth.users
for each row execute function private.enforce_myspace_auth_allowlist();

create table if not exists public.app_records (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  record_type text not null check (length(record_type) between 1 and 80),
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists app_records_owner_type_updated on public.app_records(owner_id, record_type, updated_at desc);
alter table public.app_records enable row level security;
alter table public.app_records force row level security;
revoke all on public.app_records from public, anon;
grant select, insert, update, delete on public.app_records to authenticated;
drop policy if exists myspace_owner_select on public.app_records;
drop policy if exists myspace_owner_insert on public.app_records;
drop policy if exists myspace_owner_update on public.app_records;
drop policy if exists myspace_owner_delete on public.app_records;
create policy myspace_owner_select on public.app_records for select to authenticated
using (owner_id = (select auth.uid()) and auth.jwt()->>'aal' = 'aal2' and (select public.is_authorized_myspace_user()));
create policy myspace_owner_insert on public.app_records for insert to authenticated
with check (owner_id = (select auth.uid()) and auth.jwt()->>'aal' = 'aal2' and (select public.is_authorized_myspace_user()));
create policy myspace_owner_update on public.app_records for update to authenticated
using (owner_id = (select auth.uid()) and auth.jwt()->>'aal' = 'aal2' and (select public.is_authorized_myspace_user()))
with check (owner_id = (select auth.uid()) and auth.jwt()->>'aal' = 'aal2' and (select public.is_authorized_myspace_user()));
create policy myspace_owner_delete on public.app_records for delete to authenticated
using (owner_id = (select auth.uid()) and auth.jwt()->>'aal' = 'aal2' and (select public.is_authorized_myspace_user()));

-- Private file bucket. Store each user's files under their auth UUID folder.
insert into storage.buckets(id, name, public, file_size_limit)
values ('myspace-private', 'myspace-private', false, 20971520)
on conflict (id) do update set public = false, file_size_limit = 20971520;
drop policy if exists myspace_storage_read on storage.objects;
drop policy if exists myspace_storage_insert on storage.objects;
drop policy if exists myspace_storage_update on storage.objects;
drop policy if exists myspace_storage_delete on storage.objects;
create policy myspace_storage_read on storage.objects for select to authenticated
using (bucket_id = 'myspace-private' and (storage.foldername(name))[1] = (select auth.uid())::text and auth.jwt()->>'aal' = 'aal2' and (select public.is_authorized_myspace_user()));
create policy myspace_storage_insert on storage.objects for insert to authenticated
with check (bucket_id = 'myspace-private' and (storage.foldername(name))[1] = (select auth.uid())::text and auth.jwt()->>'aal' = 'aal2' and (select public.is_authorized_myspace_user()));
create policy myspace_storage_update on storage.objects for update to authenticated
using (bucket_id = 'myspace-private' and (storage.foldername(name))[1] = (select auth.uid())::text and auth.jwt()->>'aal' = 'aal2' and (select public.is_authorized_myspace_user()))
with check (bucket_id = 'myspace-private' and (storage.foldername(name))[1] = (select auth.uid())::text and auth.jwt()->>'aal' = 'aal2' and (select public.is_authorized_myspace_user()));
create policy myspace_storage_delete on storage.objects for delete to authenticated
using (bucket_id = 'myspace-private' and (storage.foldername(name))[1] = (select auth.uid())::text and auth.jwt()->>'aal' = 'aal2' and (select public.is_authorized_myspace_user()));

-- Set the only permitted account here, before creating/inviting the account.
insert into private.authorized_account(singleton, email)
values (true, lower(trim('ashrithareddy1404@gmail.com')));

