create table if not exists public.fortalfy_benefit_balances (
  profile_id uuid primary key references auth.users(id) on delete cascade,
  balance integer not null default 0 check (balance >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists public.fortalfy_benefit_ledger (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references auth.users(id) on delete cascade,
  points integer not null,
  reason text not null,
  reference_id text,
  created_at timestamptz not null default now()
);

create table if not exists public.fortalfy_activity_manual_records (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references auth.users(id) on delete cascade,
  source text not null check (source in ('manual','apple-health','health-connect')),
  steps integer check (steps is null or steps >= 0),
  distance_km numeric check (distance_km is null or distance_km >= 0),
  minutes integer check (minutes is null or minutes >= 0),
  recorded_at timestamptz not null default now()
);

alter table public.fortalfy_benefit_balances enable row level security;
alter table public.fortalfy_benefit_ledger enable row level security;
alter table public.fortalfy_activity_manual_records enable row level security;

create policy "users read own benefit balance"
  on public.fortalfy_benefit_balances for select to authenticated
  using (auth.uid() = profile_id);

create policy "users read own benefit ledger"
  on public.fortalfy_benefit_ledger for select to authenticated
  using (auth.uid() = profile_id);

create policy "users read own manual activity"
  on public.fortalfy_activity_manual_records for select to authenticated
  using (auth.uid() = profile_id);

create policy "users create own manual activity"
  on public.fortalfy_activity_manual_records for insert to authenticated
  with check (auth.uid() = profile_id);
