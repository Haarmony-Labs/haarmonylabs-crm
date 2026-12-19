-- Private file storage. Supabase only (demo mode keeps files in memory instead).
-- Only people in private.members can open, add or remove files, even if a stranger manages to sign up.
-- `npm run login` adds each partner to that list.
create schema if not exists private;
revoke all on schema private from public;
create table if not exists private.members (user_id uuid primary key references auth.users(id) on delete cascade);

create or replace function private.is_member() returns boolean
  language sql stable security definer set search_path = ''
  as $$ select exists (select 1 from private.members where user_id = (select auth.uid())) $$;
revoke all on function private.is_member() from public;
grant usage on schema private to authenticated;
grant execute on function private.is_member() to authenticated;

insert into storage.buckets (id, name, public, file_size_limit) values ('agency', 'agency', false, 52428800)
  on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit;

create policy "members open agency files" on storage.objects for select to authenticated
  using (bucket_id = 'agency' and (select private.is_member()));
create policy "members add agency files" on storage.objects for insert to authenticated
  with check (bucket_id = 'agency' and (select private.is_member()));
create policy "members remove agency files" on storage.objects for delete to authenticated
  using (bucket_id = 'agency' and (select private.is_member()));
