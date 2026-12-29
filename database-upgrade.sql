-- Spotter database add-on. Optional: the app works without it.
-- Run once in Supabase: SQL Editor > New query > paste > Run. It is safe to run twice.
-- It switches on account deletion, blocking and reporting, and refuses impossible workouts.
-- Nothing already saved is changed or removed when you run it.
begin;

create table if not exists public.blocks (
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  blocked uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (owner, blocked), check (owner <> blocked));
alter table public.blocks enable row level security;
drop policy if exists "own blocks" on public.blocks;
create policy "own blocks" on public.blocks for all to authenticated using (owner = auth.uid()) with check (owner = auth.uid());
grant select, insert, delete on public.blocks to authenticated;

-- Reports can be sent but not read from the app. Read them in the Supabase table editor.
create table if not exists public.reports (
  id bigint generated always as identity primary key,
  reporter uuid default auth.uid() references auth.users(id) on delete set null,
  about uuid references auth.users(id) on delete set null,
  reason text not null check (char_length(reason) between 1 and 1000),
  created_at timestamptz not null default now());
alter table public.reports enable row level security;
drop policy if exists "send reports" on public.reports;
create policy "send reports" on public.reports for insert to authenticated with check (reporter = auth.uid());
grant insert (about, reason) on public.reports to authenticated;

create or replace function public.stop_blocked_friendships() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.blocks x where (x.owner = new.a and x.blocked = new.b) or (x.owner = new.b and x.blocked = new.a)) then
    raise exception 'You can''t send this person a request.';
  end if;
  return new;
end $$;
drop trigger if exists stop_blocked_friendships on public.friendships;
create trigger stop_blocked_friendships before insert or update on public.friendships for each row execute function public.stop_blocked_friendships();

-- Deletes the signed-in person's own account and everything they own. Nobody else's.
create or replace function public.delete_my_account() returns void language plpgsql security definer set search_path = '' as $$
declare who uuid := auth.uid();
begin
  if who is null then raise exception 'Not signed in'; end if;
  delete from public.shares where owner = who or viewer = who;
  delete from public.friendships where a = who or b = who;
  delete from public.sessions where owner = who;
  delete from public.workouts where user_id = who;
  delete from public.prefs where id = who;
  delete from public.profiles where id = who;
  delete from auth.users where id = who;
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- Last line of defence. "not valid" means it only checks workouts saved from now on.
create or replace function public.workout_ok(d jsonb) returns boolean language sql immutable set search_path = '' as $$
  select case
    when d->>'type' in ('lift','body') then jsonb_typeof(d->'sets') = 'array' and jsonb_array_length(d->'sets') between 1 and 50 and not exists (
      select 1 from jsonb_array_elements(d->'sets') s where jsonb_typeof(s->'r') is distinct from 'number' or (s->>'r')::numeric not between 0 and 86400
        or (s ? 'w' and (jsonb_typeof(s->'w') <> 'number' or (s->>'w')::numeric not between 0 and 2000)))
    else d->>'type' in ('cardio','class') end and char_length(coalesce(d->>'ex','')) between 1 and 60 and pg_column_size(d) < 20000 $$;
alter table public.workouts drop constraint if exists workout_ok;
alter table public.workouts add constraint workout_ok check (public.workout_ok(data::jsonb) is true) not valid;

create or replace function public.app_features() returns jsonb language sql stable set search_path = '' as $$ select '{"accountDeletion":true,"blocking":true}'::jsonb $$;
grant execute on function public.app_features() to authenticated;
commit;
