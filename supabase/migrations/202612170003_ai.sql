create table if not exists public.hta_ai_usage (user_id uuid not null references auth.users(id), day date not null, calls integer not null default 0, primary key(user_id,day));
alter table public.hta_ai_usage enable row level security;
revoke all on public.hta_ai_usage from anon, authenticated;
create or replace function public.hta_ai_reserve() returns boolean language plpgsql security definer set search_path=public as $$ declare n integer; begin if auth.uid() is null or not public.hta_is_admin() then return false; end if; insert into public.hta_ai_usage(user_id,day,calls) values(auth.uid(),current_date,1) on conflict(user_id,day) do update set calls=hta_ai_usage.calls+1 where hta_ai_usage.calls<20 returning calls into n; return n is not null; end; $$;
revoke all on function public.hta_ai_reserve() from public;
grant execute on function public.hta_ai_reserve() to authenticated;