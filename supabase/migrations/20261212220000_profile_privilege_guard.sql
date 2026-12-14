-- Prevents privilege and billing escalation through direct profile updates/inserts.
-- Service-role operations (auth.uid() is null) remain available to administrative jobs.

do $$
begin
  if not exists (
    select 1 from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public' and t.typname = 'profile_status'
  ) then
    create type public.profile_status as enum ('active', 'inactive', 'pending', 'blocked');
  end if;
end;
$$;

alter table public.profiles
  add column if not exists status public.profile_status;

alter table public.profiles
  add column if not exists is_owner boolean;

alter table public.profiles
  add column if not exists plan text,
  add column if not exists stripe_customer_id text,
  add column if not exists last_login_at timestamptz;

update public.profiles
set status = 'active'
where status is null;

update public.profiles
set is_owner = (role::text = 'owner')
where is_owner is null;

alter table public.profiles
  alter column status set default 'pending',
  alter column status set not null,
  alter column is_owner set default false,
  alter column is_owner set not null;

create or replace function public.is_owner(check_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = check_user_id
      and p.status = 'active'
      and (p.role::text = 'owner' or p.is_owner = true)
  );
$$;

create or replace function public.is_admin(check_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = check_user_id
      and p.status = 'active'
      and (
        p.role::text in ('owner', 'admin')
        or p.is_admin = true
        or p.is_owner = true
      )
  );
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select public.is_admin(auth.uid());
$$;

grant execute on function public.is_owner(uuid) to authenticated;
grant execute on function public.is_admin(uuid) to authenticated;
grant execute on function public.is_admin() to authenticated;

create or replace function public.profiles_guard_privileged_columns()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and not public.is_admin(auth.uid()) then
    if tg_op = 'INSERT' then
      if new.role is distinct from 'teacher'
        or new.status is distinct from 'pending'
        or coalesce(new.is_admin, false) is true
        or coalesce(new.is_owner, false) is true
        or new.plan is distinct from null
        or coalesce(new.stripe_customer_id, '') <> ''
        or new.last_login_at is not null
      then
        raise exception 'profile privileges and billing fields are read-only';
      end if;
    else
      if (to_jsonb(new) - array[
        'full_name',
        'avatar_url',
        'school_name',
        'bio',
        'community_public',
        'phone',
        'cover_url',
        'teaching_areas',
        'updated_at'
      ]) is distinct from (to_jsonb(old) - array[
        'full_name',
        'avatar_url',
        'school_name',
        'bio',
        'community_public',
        'phone',
        'cover_url',
        'teaching_areas',
        'updated_at'
      ]) then
        raise exception 'profile fields are read-only';
      end if;

      if new.role is distinct from old.role
        or new.status is distinct from old.status
        or new.is_admin is distinct from old.is_admin
        or new.is_owner is distinct from old.is_owner
        or new.plan is distinct from old.plan
        or new.stripe_customer_id is distinct from old.stripe_customer_id
        or new.last_login_at is distinct from old.last_login_at
      then
        raise exception 'profile privileges and billing fields are read-only';
      end if;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists profiles_guard_privileged_columns_insert on public.profiles;
drop trigger if exists profiles_guard_privileged_columns on public.profiles;
create trigger profiles_guard_privileged_columns_insert
  before insert on public.profiles
  for each row
  execute function public.profiles_guard_privileged_columns();

drop trigger if exists profiles_guard_privileged_columns_update on public.profiles;
create trigger profiles_guard_privileged_columns_update
  before update on public.profiles
  for each row
  execute function public.profiles_guard_privileged_columns();

drop policy if exists "profiles_update_own_fields" on public.profiles;
create policy "profiles_update_own_fields"
on public.profiles
for update
to authenticated
using (id = auth.uid() or public.is_admin())
with check (id = auth.uid() or public.is_admin(auth.uid()));

-- Rollback, run only in a reviewed maintenance window:
-- drop trigger if exists profiles_guard_privileged_columns_insert on public.profiles;
-- drop trigger if exists profiles_guard_privileged_columns_update on public.profiles;
-- Re-enable only the previously reviewed historical policy and trigger definitions.
