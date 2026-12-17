create table public.hta_projects (id uuid primary key default gen_random_uuid(), owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade, title text not null check (char_length(title) between 1 and 250), payload jsonb not null check (octet_length(payload::text) <= 1000000), created_at timestamptz not null default now());
alter table public.hta_projects enable row level security;
revoke all on public.hta_projects from anon, authenticated;
grant select, insert, delete on public.hta_projects to authenticated;
create policy own_read on public.hta_projects for select to authenticated using ((select auth.uid()) = owner_id);
create policy own_insert on public.hta_projects for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy own_delete on public.hta_projects for delete to authenticated using ((select auth.uid()) = owner_id);
