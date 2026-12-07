-- Jood Shared Family & Childcare Calendar
-- Supabase / PostgreSQL Schema (Phases 1-4 ready)
-- Run this in the Supabase SQL Editor to initialise your database.

create extension if not exists "pgcrypto";

-- 1. Households
create table if not exists public.households (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  timezone text not null default 'Europe/London',
  created_at timestamptz not null default now()
);

-- 2. Adults belonging to a household
-- Note: Private email addresses are never displayed in family-facing calendar views.
create table if not exists public.adults (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  auth_user_id uuid references auth.users(id) on delete set null,
  display_name text not null,
  color_hex text not null default '#1D4ED8',
  created_at timestamptz not null default now()
);

create index if not exists idx_adults_household_id on public.adults(household_id);

-- 3. Calendar events / commitments
-- Includes RFC 5545 fields (uid, sequence, status, source) to support
-- Phase 2 (ICS export), Phase 3 (ICS import/deduplication), and Phase 4 (inbound email).
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  adult_id uuid not null references public.adults(id) on delete cascade,
  uid text not null,
  title text not null,
  start_at timestamptz not null,
  end_at timestamptz not null,
  notes text not null default '',
  source text not null default 'manual' check (source in ('manual', 'ics_import', 'inbound_email')),
  status text not null default 'confirmed' check (status in ('confirmed', 'cancelled')),
  sequence integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint events_end_after_start check (end_at > start_at),
  constraint events_household_uid_unique unique (household_id, uid)
);

create index if not exists idx_events_household_start on public.events(household_id, start_at);
create index if not exists idx_events_adult_id on public.events(adult_id);

-- 4. Sync audit log (used in Phases 2-4 for ICS import/export and inbound email tracking)
create table if not exists public.sync_logs (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  direction text not null check (direction in ('export', 'import', 'inbound_email')),
  reference_name text not null default '',
  created_count integer not null default 0,
  updated_count integer not null default 0,
  cancelled_count integer not null default 0,
  created_at timestamptz not null default now()
);

-- Automatically maintain updated_at on events
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_events_updated_at on public.events;
create trigger trg_events_updated_at
before update on public.events
for each row
execute function public.set_updated_at();

-- Row Level Security (RLS)
alter table public.households enable row level security;
alter table public.adults enable row level security;
alter table public.events enable row level security;
alter table public.sync_logs enable row level security;

-- Prototype policies:
-- During local Phase 1 prototyping without login, allow anon access scoped to the configured household.
-- Before production/public deployment, replace these with auth.uid()-based household membership policies.
drop policy if exists "prototype_households_read" on public.households;
create policy "prototype_households_read" on public.households
  for select using (true);

drop policy if exists "prototype_adults_read" on public.adults;
create policy "prototype_adults_read" on public.adults
  for select using (true);

drop policy if exists "prototype_events_all" on public.events;
create policy "prototype_events_all" on public.events
  for all using (true) with check (true);

drop policy if exists "prototype_sync_logs_all" on public.sync_logs;
create policy "prototype_sync_logs_all" on public.sync_logs
  for all using (true) with check (true);
