-- Strengthens post-checkout account activation without changing historical migrations.
-- Claims are keyed by Checkout session so repeat purchases by one email are supported.

alter table public.subscription_activation_claims
  add column if not exists id uuid;

update public.subscription_activation_claims
set id = gen_random_uuid()
where id is null;

alter table public.subscription_activation_claims
  alter column id set default gen_random_uuid(),
  alter column id set not null;

do $$
declare
  primary_key_name text;
begin
  select c.conname
  into primary_key_name
  from pg_constraint c
  where c.conrelid = 'public.subscription_activation_claims'::regclass
    and c.contype = 'p';

  if primary_key_name is not null then
    execute format(
      'alter table public.subscription_activation_claims drop constraint %I',
      primary_key_name
    );
  end if;

  if not exists (
    select 1
    from pg_constraint c
    where c.conrelid = 'public.subscription_activation_claims'::regclass
      and c.contype = 'p'
  ) then
    alter table public.subscription_activation_claims
      add constraint subscription_activation_claims_pkey primary key (id);
  end if;
end;
$$;

alter table public.subscription_activation_claims
  add column if not exists expires_at timestamptz;

alter table public.subscription_activation_claims
  add column if not exists consumed_at timestamptz;

update public.subscription_activation_claims
set expires_at = coalesce(expires_at, claimed_at + interval '30 minutes')
where expires_at is null;

create unique index if not exists subscription_activation_claims_session_uidx
  on public.subscription_activation_claims (checkout_session_id)
  where checkout_session_id is not null;

create index if not exists subscription_activation_claims_expiry_idx
  on public.subscription_activation_claims (expires_at);

comment on column public.subscription_activation_claims.checkout_session_id is
  'Verified Stripe Checkout session used once for account activation.';

comment on column public.subscription_activation_claims.consumed_at is
  'Timestamp when this activation claim was completed or consumed.';

-- Rollback, only after reviewing active activation flows:
-- drop index if exists public.subscription_activation_claims_session_uidx;
-- drop index if exists public.subscription_activation_claims_expiry_idx;
-- alter table public.subscription_activation_claims drop column if exists consumed_at;
-- alter table public.subscription_activation_claims drop column if exists expires_at;
-- Restoring an email primary key is unsafe after recurring claims exist. Restore
-- only after exporting/merging all claims and reviewing the retained session IDs.
