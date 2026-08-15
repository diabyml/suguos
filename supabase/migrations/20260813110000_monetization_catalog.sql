create extension if not exists pgcrypto with schema extensions;

create type public.plan_version_status as enum ('draft', 'active', 'retired');
create type public.entitlement_value_type as enum ('boolean', 'integer');
create type public.billing_interval as enum ('monthly', 'annual');

create table public.plans (
  id uuid primary key default extensions.gen_random_uuid(),
  code text not null unique check (code ~ '^[a-z][a-z0-9_]*$'),
  display_name_key text not null,
  is_active boolean not null default true,
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.plan_versions (
  id uuid primary key default extensions.gen_random_uuid(),
  plan_id uuid not null references public.plans(id),
  version integer not null check (version > 0),
  status public.plan_version_status not null default 'draft',
  effective_from timestamptz,
  retired_at timestamptz,
  created_at timestamptz not null default now(),
  unique (plan_id, version)
);

create table public.plan_prices (
  id uuid primary key default extensions.gen_random_uuid(),
  plan_version_id uuid not null references public.plan_versions(id),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  amount_minor bigint not null check (amount_minor >= 0),
  billing_interval public.billing_interval not null,
  is_sellable boolean not null default false,
  provider_price_id text,
  effective_from timestamptz,
  effective_to timestamptz,
  created_at timestamptz not null default now(),
  unique (plan_version_id, currency, billing_interval)
);

create table public.entitlement_definitions (
  code text primary key check (code ~ '^[a-z][a-z0-9_]*$'),
  value_type public.entitlement_value_type not null,
  description text not null,
  default_boolean boolean,
  default_integer bigint,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  check (
    (value_type = 'boolean' and default_boolean is not null and default_integer is null) or
    (value_type = 'integer' and default_integer is not null and default_integer >= 0 and default_boolean is null)
  )
);

create table public.plan_entitlements (
  plan_version_id uuid not null references public.plan_versions(id),
  entitlement_code text not null references public.entitlement_definitions(code),
  boolean_value boolean,
  integer_value bigint check (integer_value >= 0),
  created_at timestamptz not null default now(),
  primary key (plan_version_id, entitlement_code),
  check (num_nonnulls(boolean_value, integer_value) = 1)
);

alter table public.plans enable row level security;
alter table public.plan_versions enable row level security;
alter table public.plan_prices enable row level security;
alter table public.entitlement_definitions enable row level security;
alter table public.plan_entitlements enable row level security;

-- Catalog records are platform-controlled. No client grants are added in Milestone 0.
revoke all on public.plans, public.plan_versions, public.plan_prices,
  public.entitlement_definitions, public.plan_entitlements from anon, authenticated;

comment on table public.plan_prices is 'Versioned Sugu subscription prices; no production amount is seeded in Milestone 0.';
