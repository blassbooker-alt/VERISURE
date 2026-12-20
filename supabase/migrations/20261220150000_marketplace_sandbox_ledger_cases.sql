-- Sandbox-only financial journal and purchase-protection case foundation.
-- This does not hold, transfer, or represent real customer funds.

create table if not exists public.marketplace_sandbox_transactions (
  id uuid primary key default gen_random_uuid(),
  platform text not null check (platform in ('fortalshop', 'fortalfy_food')),
  source_order_id uuid not null,
  customer_id uuid not null references auth.users(id) on delete restrict,
  merchant_id uuid references auth.users(id) on delete restrict,
  provider text not null default 'mercado_pago' check (provider = 'mercado_pago'),
  environment text not null default 'sandbox' check (environment = 'sandbox'),
  provider_payment_id text,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected', 'cancelled', 'refunded', 'charged_back')),
  amount_cents bigint not null check (amount_cents > 0),
  currency char(3) not null default 'BRL' check (currency = 'BRL'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (platform, source_order_id),
  unique (provider, provider_payment_id)
);

create index if not exists marketplace_sandbox_transactions_customer_idx
  on public.marketplace_sandbox_transactions(customer_id, created_at desc);
create index if not exists marketplace_sandbox_transactions_merchant_idx
  on public.marketplace_sandbox_transactions(merchant_id, created_at desc)
  where merchant_id is not null;

create table if not exists public.marketplace_sandbox_payment_events (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid not null references public.marketplace_sandbox_transactions(id) on delete restrict,
  provider text not null default 'mercado_pago' check (provider = 'mercado_pago'),
  provider_payment_id text not null,
  provider_status text not null
    check (provider_status in ('pending', 'approved', 'rejected', 'cancelled', 'refunded', 'charged_back')),
  amount_cents bigint not null check (amount_cents > 0),
  currency char(3) not null check (currency = 'BRL'),
  payload jsonb not null default '{}'::jsonb check (jsonb_typeof(payload) = 'object'),
  received_at timestamptz not null default now(),
  unique (provider, provider_payment_id, provider_status)
);
create index if not exists marketplace_sandbox_payment_events_transaction_idx
  on public.marketplace_sandbox_payment_events(transaction_id, received_at desc);

create table if not exists public.marketplace_sandbox_ledger_entries (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid not null references public.marketplace_sandbox_transactions(id) on delete restrict,
  event_id uuid not null references public.marketplace_sandbox_payment_events(id) on delete restrict,
  entry_key text not null unique,
  line_number smallint not null check (line_number in (1, 2)),
  entry_type text not null
    check (entry_type in ('payment_capture', 'refund_reversal', 'chargeback_reversal')),
  account_code text not null
    check (account_code in ('sandbox_provider_clearing', 'sandbox_customer_payment')),
  amount_cents bigint not null check (amount_cents <> 0),
  currency char(3) not null default 'BRL' check (currency = 'BRL'),
  created_at timestamptz not null default now(),
  unique (event_id, line_number)
);
create index if not exists marketplace_sandbox_ledger_transaction_idx
  on public.marketplace_sandbox_ledger_entries(transaction_id, created_at);

create table if not exists public.marketplace_sandbox_protection_cases (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid not null references public.marketplace_sandbox_transactions(id) on delete restrict,
  customer_id uuid not null references auth.users(id) on delete restrict,
  case_type text not null check (case_type in ('refund_request', 'provider_chargeback')),
  reason text not null check (reason in (
    'not_received', 'incorrect_item', 'not_as_described', 'damaged',
    'incomplete_order', 'wrong_quantity', 'food_quality', 'duplicate_charge', 'other'
  )),
  details text not null check (char_length(btrim(details)) between 10 and 4000),
  requested_amount_cents bigint not null check (requested_amount_cents > 0),
  status text not null default 'received'
    check (status in (
      'received', 'in_review', 'needs_information',
      'approved_internal', 'rejected_internal', 'closed'
    )),
  decision_note text check (decision_note is null or char_length(decision_note) <= 4000),
  reviewer_id uuid references auth.users(id) on delete restrict,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    (reviewer_id is null and reviewed_at is null)
    or (reviewer_id is not null and reviewed_at is not null)
  )
);
create unique index if not exists marketplace_sandbox_one_open_refund_case_idx
  on public.marketplace_sandbox_protection_cases(transaction_id)
  where case_type = 'refund_request' and status not in ('rejected_internal', 'closed');
create unique index if not exists marketplace_sandbox_one_chargeback_case_idx
  on public.marketplace_sandbox_protection_cases(transaction_id)
  where case_type = 'provider_chargeback';
create index if not exists marketplace_sandbox_cases_customer_idx
  on public.marketplace_sandbox_protection_cases(customer_id, created_at desc);

create table if not exists public.marketplace_sandbox_case_events (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.marketplace_sandbox_protection_cases(id) on delete restrict,
  actor_id uuid references auth.users(id) on delete restrict,
  event_type text not null check (event_type in ('opened', 'reviewed', 'status_changed')),
  previous_status text,
  new_status text not null,
  note text check (note is null or char_length(note) <= 4000),
  created_at timestamptz not null default now()
);
create index if not exists marketplace_sandbox_case_events_case_idx
  on public.marketplace_sandbox_case_events(case_id, created_at);

create or replace function public.prevent_marketplace_sandbox_history_changes()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'Sandbox financial and case history is append-only';
end;
$$;

create or replace function public.prevent_marketplace_sandbox_record_deletion()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'Sandbox financial records cannot be deleted';
end;
$$;

create or replace function public.assert_marketplace_sandbox_journal_balanced()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  entry_count integer;
  entry_total bigint;
  account_count integer;
  type_count integer;
begin
  select count(*), coalesce(sum(amount_cents), 0),
         count(distinct account_code), count(distinct entry_type)
  into entry_count, entry_total, account_count, type_count
  from public.marketplace_sandbox_ledger_entries
  where event_id = new.event_id;
  if entry_count <> 2 or entry_total <> 0 or account_count <> 2 or type_count <> 1 then
    raise exception 'Sandbox ledger event must contain two balanced entries';
  end if;
  return null;
end;
$$;

drop trigger if exists marketplace_sandbox_transactions_no_delete
  on public.marketplace_sandbox_transactions;
create trigger marketplace_sandbox_transactions_no_delete
before delete on public.marketplace_sandbox_transactions
for each row execute function public.prevent_marketplace_sandbox_record_deletion();

drop trigger if exists marketplace_sandbox_cases_no_delete
  on public.marketplace_sandbox_protection_cases;
create trigger marketplace_sandbox_cases_no_delete
before delete on public.marketplace_sandbox_protection_cases
for each row execute function public.prevent_marketplace_sandbox_record_deletion();

drop trigger if exists marketplace_sandbox_payment_events_immutable
  on public.marketplace_sandbox_payment_events;
create trigger marketplace_sandbox_payment_events_immutable
before update or delete on public.marketplace_sandbox_payment_events
for each row execute function public.prevent_marketplace_sandbox_history_changes();

drop trigger if exists marketplace_sandbox_ledger_entries_immutable
  on public.marketplace_sandbox_ledger_entries;
create trigger marketplace_sandbox_ledger_entries_immutable
before update or delete on public.marketplace_sandbox_ledger_entries
for each row execute function public.prevent_marketplace_sandbox_history_changes();

drop trigger if exists marketplace_sandbox_case_events_immutable
  on public.marketplace_sandbox_case_events;
create trigger marketplace_sandbox_case_events_immutable
before update or delete on public.marketplace_sandbox_case_events
for each row execute function public.prevent_marketplace_sandbox_history_changes();

drop trigger if exists marketplace_sandbox_ledger_entries_balanced
  on public.marketplace_sandbox_ledger_entries;
create constraint trigger marketplace_sandbox_ledger_entries_balanced
after insert on public.marketplace_sandbox_ledger_entries
deferrable initially deferred
for each row execute function public.assert_marketplace_sandbox_journal_balanced();

alter table public.marketplace_sandbox_transactions enable row level security;
alter table public.marketplace_sandbox_payment_events enable row level security;
alter table public.marketplace_sandbox_ledger_entries enable row level security;
alter table public.marketplace_sandbox_protection_cases enable row level security;
alter table public.marketplace_sandbox_case_events enable row level security;

drop policy if exists "sandbox transactions visible to owner or admin"
  on public.marketplace_sandbox_transactions;
create policy "sandbox transactions visible to owner or admin"
  on public.marketplace_sandbox_transactions for select to authenticated
  using (
    customer_id = auth.uid()
    or merchant_id = auth.uid()
    or coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'
  );

drop policy if exists "sandbox payment events visible to transaction parties"
  on public.marketplace_sandbox_payment_events;
create policy "sandbox payment events visible to transaction parties"
  on public.marketplace_sandbox_payment_events for select to authenticated
  using (
    exists (
      select 1 from public.marketplace_sandbox_transactions t
      where t.id = transaction_id
        and (
          t.customer_id = auth.uid()
          or t.merchant_id = auth.uid()
          or coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'
        )
    )
  );

drop policy if exists "sandbox ledger visible to transaction parties"
  on public.marketplace_sandbox_ledger_entries;
create policy "sandbox ledger visible to transaction parties"
  on public.marketplace_sandbox_ledger_entries for select to authenticated
  using (
    exists (
      select 1 from public.marketplace_sandbox_transactions t
      where t.id = transaction_id
        and (
          t.customer_id = auth.uid()
          or t.merchant_id = auth.uid()
          or coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'
        )
    )
  );

drop policy if exists "sandbox cases visible to owner or admin"
  on public.marketplace_sandbox_protection_cases;
create policy "sandbox cases visible to owner or admin"
  on public.marketplace_sandbox_protection_cases for select to authenticated
  using (
    customer_id = auth.uid()
    or coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'
  );

drop policy if exists "sandbox case events visible to case owner or admin"
  on public.marketplace_sandbox_case_events;
create policy "sandbox case events visible to case owner or admin"
  on public.marketplace_sandbox_case_events for select to authenticated
  using (
    exists (
      select 1
      from public.marketplace_sandbox_protection_cases c
      where c.id = case_id
        and (
          c.customer_id = auth.uid()
          or coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'
        )
    )
  );

revoke all on public.marketplace_sandbox_transactions,
  public.marketplace_sandbox_payment_events,
  public.marketplace_sandbox_ledger_entries,
  public.marketplace_sandbox_protection_cases,
  public.marketplace_sandbox_case_events
  from public, anon, authenticated;
grant select on public.marketplace_sandbox_transactions,
  public.marketplace_sandbox_payment_events,
  public.marketplace_sandbox_ledger_entries,
  public.marketplace_sandbox_protection_cases,
  public.marketplace_sandbox_case_events to authenticated;

create or replace function public.record_sandbox_marketplace_payment_event(
  p_platform text,
  p_order_id uuid,
  p_customer_id uuid,
  p_provider_payment_id text,
  p_status text,
  p_amount_cents bigint,
  p_currency text,
  p_payload jsonb default '{}'::jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  transaction_row public.marketplace_sandbox_transactions%rowtype;
  event_id uuid;
  is_new_event boolean;
  reversal_type text;
begin
  if coalesce(auth.jwt() ->> 'role', '') <> 'service_role' then
    raise exception 'Only the sandbox payment service may record provider events';
  end if;
  if p_platform <> 'fortalshop' or p_order_id is null or p_customer_id is null
     or p_provider_payment_id is null or btrim(p_provider_payment_id) = ''
     or p_status not in ('pending', 'approved', 'rejected', 'cancelled', 'refunded', 'charged_back')
     or p_amount_cents is null or p_amount_cents <= 0 or p_currency <> 'BRL'
     or jsonb_typeof(coalesce(p_payload, '{}'::jsonb)) <> 'object' then
    raise exception 'Invalid sandbox marketplace payment event';
  end if;

  insert into public.marketplace_sandbox_transactions (
    platform, source_order_id, customer_id, provider_payment_id,
    status, amount_cents, currency
  )
  values (
    p_platform, p_order_id, p_customer_id, p_provider_payment_id,
    p_status, p_amount_cents, p_currency
  )
  on conflict (platform, source_order_id) do nothing;

  select * into transaction_row
  from public.marketplace_sandbox_transactions
  where platform = p_platform and source_order_id = p_order_id
  for update;
  if not found or transaction_row.customer_id <> p_customer_id
     or transaction_row.amount_cents <> p_amount_cents
     or transaction_row.currency <> p_currency
     or transaction_row.provider_payment_id is distinct from p_provider_payment_id then
    raise exception 'Provider payment does not match the sandbox order';
  end if;

  insert into public.marketplace_sandbox_payment_events (
    transaction_id, provider_payment_id, provider_status,
    amount_cents, currency, payload
  )
  values (
    transaction_row.id, p_provider_payment_id, p_status,
    p_amount_cents, p_currency, coalesce(p_payload, '{}'::jsonb)
  )
  on conflict (provider, provider_payment_id, provider_status) do nothing
  returning id into event_id;
  is_new_event := event_id is not null;

  if not is_new_event then
    select id into event_id
    from public.marketplace_sandbox_payment_events
    where provider = 'mercado_pago'
      and provider_payment_id = p_provider_payment_id
      and provider_status = p_status;
    return transaction_row.id;
  end if;

  if p_status = 'approved'
     and transaction_row.status not in ('refunded', 'charged_back')
     and not exists (
       select 1 from public.marketplace_sandbox_ledger_entries
       where transaction_id = transaction_row.id and entry_type = 'payment_capture'
     ) then
    insert into public.marketplace_sandbox_ledger_entries (
      transaction_id, event_id, entry_key, line_number, entry_type, account_code, amount_cents
    ) values
      (transaction_row.id, event_id, p_provider_payment_id || ':capture:1',
       1, 'payment_capture', 'sandbox_provider_clearing', p_amount_cents),
      (transaction_row.id, event_id, p_provider_payment_id || ':capture:2',
       2, 'payment_capture', 'sandbox_customer_payment', -p_amount_cents);
  elsif p_status in ('refunded', 'charged_back')
     and exists (
       select 1 from public.marketplace_sandbox_ledger_entries
       where transaction_id = transaction_row.id and entry_type = 'payment_capture'
     )
     and not exists (
       select 1 from public.marketplace_sandbox_ledger_entries
       where transaction_id = transaction_row.id
         and entry_type in ('refund_reversal', 'chargeback_reversal')
     ) then
    reversal_type := case when p_status = 'refunded'
      then 'refund_reversal' else 'chargeback_reversal' end;
    insert into public.marketplace_sandbox_ledger_entries (
      transaction_id, event_id, entry_key, line_number, entry_type, account_code, amount_cents
    ) values
      (transaction_row.id, event_id, p_provider_payment_id || ':' || p_status || ':1',
       1, reversal_type, 'sandbox_provider_clearing', -p_amount_cents),
      (transaction_row.id, event_id, p_provider_payment_id || ':' || p_status || ':2',
       2, reversal_type, 'sandbox_customer_payment', p_amount_cents);
  end if;

  if p_status = 'charged_back' then
    insert into public.marketplace_sandbox_protection_cases (
      transaction_id, customer_id, case_type, reason, details, requested_amount_cents, status
    )
    values (
      transaction_row.id, p_customer_id, 'provider_chargeback', 'other',
      'Disputa reportada pelo provedor no ambiente de sandbox.',
      p_amount_cents, 'in_review'
    )
    on conflict do nothing;
    if not exists (
      select 1 from public.marketplace_sandbox_protection_cases
      where transaction_id = transaction_row.id and case_type = 'provider_chargeback'
    ) then
      raise exception 'Could not create sandbox provider dispute case';
    end if;
    insert into public.marketplace_sandbox_case_events (
      case_id, event_type, previous_status, new_status, note
    )
    select id, 'opened', null, 'in_review',
      'Disputa reportada pelo provedor no ambiente de sandbox.'
    from public.marketplace_sandbox_protection_cases
    where transaction_id = transaction_row.id and case_type = 'provider_chargeback'
    on conflict do nothing;
  end if;

  update public.marketplace_sandbox_transactions
  set status = case
        when p_status in ('refunded', 'charged_back') then p_status
        when p_status = 'approved' and status not in ('refunded', 'charged_back') then 'approved'
        when p_status in ('rejected', 'cancelled') and status = 'pending' then p_status
        when p_status = 'pending' and status not in ('approved', 'refunded', 'charged_back') then 'pending'
        else status
      end,
      updated_at = now()
  where id = transaction_row.id;

  return transaction_row.id;
end;
$$;

create or replace function public.open_sandbox_marketplace_refund_case(
  p_transaction_id uuid,
  p_reason text,
  p_details text,
  p_requested_amount_cents bigint
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  transaction_row public.marketplace_sandbox_transactions%rowtype;
  case_id uuid;
begin
  if auth.uid() is null then raise exception 'Authentication is required'; end if;
  if p_reason not in (
    'not_received', 'incorrect_item', 'not_as_described', 'damaged',
    'incomplete_order', 'wrong_quantity', 'food_quality', 'duplicate_charge', 'other'
  ) or p_requested_amount_cents is null or p_requested_amount_cents <= 0
     or char_length(btrim(coalesce(p_details, ''))) not between 10 and 4000 then
    raise exception 'Invalid sandbox refund request';
  end if;

  select * into transaction_row
  from public.marketplace_sandbox_transactions
  where id = p_transaction_id and customer_id = auth.uid()
  for update;
  if not found then raise exception 'Sandbox purchase was not found'; end if;
  if transaction_row.environment <> 'sandbox' or transaction_row.status <> 'approved'
     or p_requested_amount_cents > transaction_row.amount_cents then
    raise exception 'Sandbox purchase is not eligible for this refund request';
  end if;

  insert into public.marketplace_sandbox_protection_cases (
    transaction_id, customer_id, case_type, reason, details, requested_amount_cents
  )
  values (
    transaction_row.id, auth.uid(), 'refund_request', p_reason,
    btrim(p_details), p_requested_amount_cents
  )
  returning id into case_id;

  insert into public.marketplace_sandbox_case_events (
    case_id, actor_id, event_type, new_status, note
  ) values (case_id, auth.uid(), 'opened', 'received', 'Solicitação recebida em sandbox.');

  return case_id;
exception
  when unique_violation then
    raise exception 'A sandbox refund request is already open for this purchase';
end;
$$;

create or replace function public.review_sandbox_marketplace_case(
  p_case_id uuid,
  p_status text,
  p_decision_note text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  case_row public.marketplace_sandbox_protection_cases%rowtype;
begin
  if coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') <> 'admin' then
    raise exception 'Only a Fortalfy administrator may review sandbox cases';
  end if;
  if p_status not in (
    'in_review', 'needs_information', 'approved_internal', 'rejected_internal', 'closed'
  ) or char_length(btrim(coalesce(p_decision_note, ''))) not between 5 and 4000 then
    raise exception 'Invalid sandbox case decision';
  end if;

  select * into case_row
  from public.marketplace_sandbox_protection_cases
  where id = p_case_id
  for update;
  if not found then raise exception 'Sandbox case was not found'; end if;
  if case_row.status in ('approved_internal', 'rejected_internal', 'closed') then
    raise exception 'Sandbox case is already finalized';
  end if;

  update public.marketplace_sandbox_protection_cases
  set status = p_status,
      decision_note = btrim(p_decision_note),
      reviewer_id = auth.uid(),
      reviewed_at = now(),
      updated_at = now()
  where id = p_case_id;

  insert into public.marketplace_sandbox_case_events (
    case_id, actor_id, event_type, previous_status, new_status, note
  ) values (
    p_case_id, auth.uid(),
    case when case_row.status = p_status then 'reviewed' else 'status_changed' end,
    case_row.status, p_status, btrim(p_decision_note)
  );
end;
$$;

revoke all on function public.record_sandbox_marketplace_payment_event(
  text, uuid, uuid, text, text, bigint, text, jsonb
) from public, anon, authenticated;
grant execute on function public.record_sandbox_marketplace_payment_event(
  text, uuid, uuid, text, text, bigint, text, jsonb
) to service_role;

revoke all on function public.open_sandbox_marketplace_refund_case(uuid, text, text, bigint)
  from public, anon;
grant execute on function public.open_sandbox_marketplace_refund_case(uuid, text, text, bigint)
  to authenticated;

revoke all on function public.review_sandbox_marketplace_case(uuid, text, text)
  from public, anon;
grant execute on function public.review_sandbox_marketplace_case(uuid, text, text)
  to authenticated;
