-- Run in a fresh Supabase project as the database owner.
begin;
create table if not exists public.portfolio_admins (user_id uuid primary key references auth.users(id) on delete cascade);
alter table public.portfolio_admins enable row level security;
revoke all on public.portfolio_admins from anon, authenticated;
create or replace function public.is_portfolio_owner() returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.portfolio_admins where user_id = (select auth.uid()));
$$;
revoke all on function public.is_portfolio_owner() from public;
grant execute on function public.is_portfolio_owner() to authenticated;
create or replace function public.is_portfolio_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select (select public.is_portfolio_owner()) and coalesce((select auth.jwt())->>'aal' = 'aal2',false);
$$;
revoke all on function public.is_portfolio_admin() from public;
grant execute on function public.is_portfolio_admin() to anon, authenticated;
create table if not exists public.entries (
 id uuid primary key default gen_random_uuid(),
 kind text not null check(kind in ('profile','project','skill','experience','research','education','certification','achievement')),
 title text not null check(length(trim(title)) > 0), subtitle text not null default '', description text not null default '',
 tags text[] not null default '{}', link text not null default '', secondary_link text not null default '',
 image_path text not null default '', file_path text not null default '', featured boolean not null default false,
 published boolean not null default true, position integer not null default 10
);
alter table public.entries add column if not exists contact_email text not null default '';
create unique index if not exists one_profile on public.entries(kind) where kind='profile';
alter table public.entries enable row level security;
revoke all on public.entries from anon, authenticated;
grant select on public.entries to anon, authenticated;
grant insert, update, delete on public.entries to authenticated;
drop policy if exists entries_read on public.entries;
create policy entries_read on public.entries for select to anon, authenticated using (published or (select public.is_portfolio_admin()));
drop policy if exists entries_insert on public.entries;
create policy entries_insert on public.entries for insert to authenticated with check ((select public.is_portfolio_admin()));
drop policy if exists entries_update on public.entries;
create policy entries_update on public.entries for update to authenticated using ((select public.is_portfolio_admin())) with check ((select public.is_portfolio_admin()));
drop policy if exists entries_delete on public.entries;
create policy entries_delete on public.entries for delete to authenticated using ((select public.is_portfolio_admin()));
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('portfolio-public','portfolio-public',true,10485760,array['application/pdf','image/png','image/jpeg','image/webp']) on conflict(id) do update set public=true,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
drop policy if exists portfolio_files_read on storage.objects;
create policy portfolio_files_read on storage.objects for select to authenticated using (bucket_id='portfolio-public' and (select public.is_portfolio_admin()));
drop policy if exists portfolio_files_insert on storage.objects;
create policy portfolio_files_insert on storage.objects for insert to authenticated with check (bucket_id='portfolio-public' and (select public.is_portfolio_admin()));
drop policy if exists portfolio_files_delete on storage.objects;
create policy portfolio_files_delete on storage.objects for delete to authenticated using (bucket_id='portfolio-public' and (select public.is_portfolio_admin()));
commit;
-- IMPORTANT: public bucket downloads are public even if an entry is unpublished.
-- The dashboard account is granted access separately in 03-admin.sql.
