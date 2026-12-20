-- Apply after FORTALFY_ACTIVITY_NUTRITION_V2.sql,
-- FORTALFY_FOOD_SOCIAL_SUPABASE.sql and FORTALFY_WEEKLY_PLANS_AND_USERNAMES_V1.sql.
-- Adds dated hydration records and a scoped nutritionist report API.

begin;

alter table public.weekly_nutrition_plans
  add column if not exists daily_water_goal_ml integer;

do $$ begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'weekly_nutrition_plans_daily_water_goal_check'
  ) then
    alter table public.weekly_nutrition_plans
      add constraint weekly_nutrition_plans_daily_water_goal_check
      check (daily_water_goal_ml is null or daily_water_goal_ml between 250 and 10000);
  end if;
end $$;

create table if not exists public.fortalfy_water_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  amount_ml integer not null check (amount_ml between 50 and 2000),
  recorded_at timestamptz not null default now()
);

create index if not exists fortalfy_water_entries_user_recorded_idx
  on public.fortalfy_water_entries(user_id, recorded_at desc);

alter table public.fortalfy_water_entries enable row level security;
revoke all on public.fortalfy_water_entries from public, anon, authenticated;

create or replace function public.record_fortalfy_water(p_amount_ml integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller_id uuid := auth.uid();
  entry_row public.fortalfy_water_entries%rowtype;
  daily_total integer;
begin
  if caller_id is null then
    raise exception 'Authentication is required' using errcode = '42501';
  end if;
  if p_amount_ml is null or p_amount_ml not between 50 and 2000 then
    raise exception 'Water amount must be between 50 and 2,000 ml' using errcode = '22023';
  end if;

  insert into public.fortalfy_water_entries(user_id, amount_ml)
  values (caller_id, p_amount_ml)
  returning * into entry_row;

  insert into public.fortalfy_activity(user_id, water_ml)
  values (caller_id, p_amount_ml)
  on conflict (user_id) do update
    set water_ml = least(public.fortalfy_activity.water_ml + p_amount_ml, 10000000),
        updated_at = now();

  select coalesce(sum(amount_ml), 0)::integer into daily_total
  from public.fortalfy_water_entries
  where user_id = caller_id
    and (recorded_at at time zone 'America/Fortaleza')::date =
        (entry_row.recorded_at at time zone 'America/Fortaleza')::date;

  return jsonb_build_object(
    'entry', jsonb_build_object(
      'id', entry_row.id,
      'amountMl', entry_row.amount_ml,
      'date', to_char(entry_row.recorded_at at time zone 'America/Fortaleza', 'YYYY-MM-DD'),
      'time', to_char(entry_row.recorded_at at time zone 'America/Fortaleza', 'HH24:MI')
    ),
    'dailyWaterMl', daily_total
  );
end;
$$;

create or replace function public.get_fortalfy_nutrition_tracking()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller_id uuid := auth.uid();
  water_rows jsonb;
  food_order_rows jsonb;
begin
  if caller_id is null then
    raise exception 'Authentication is required' using errcode = '42501';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
      'id', entry.id,
      'amountMl', entry.amount_ml,
      'date', to_char(entry.recorded_at at time zone 'America/Fortaleza', 'YYYY-MM-DD'),
      'time', to_char(entry.recorded_at at time zone 'America/Fortaleza', 'HH24:MI')
    ) order by entry.recorded_at), '[]'::jsonb)
    into water_rows
  from public.fortalfy_water_entries entry
  where entry.user_id = caller_id
    and entry.recorded_at >= now() - interval '32 days';

  select coalesce(jsonb_agg(jsonb_build_object(
      'id', item.id,
      'orderId', order_row.id,
      'name', item.product_name_snapshot,
      'quantity', item.quantity,
      'date', to_char(order_row.delivered_at at time zone 'America/Fortaleza', 'YYYY-MM-DD'),
      'time', to_char(order_row.delivered_at at time zone 'America/Fortaleza', 'HH24:MI'),
      'nutritionSnapshot', item.nutrition_snapshot
    ) order by order_row.delivered_at, item.created_at), '[]'::jsonb)
    into food_order_rows
  from public.food_orders order_row
  join public.food_order_items item on item.order_id = order_row.id
  where order_row.customer_id = caller_id
    and order_row.status = 'delivered'
    and order_row.delivered_at >= now() - interval '32 days';

  return jsonb_build_object('waterEntries', water_rows, 'foodOrders', food_order_rows);
end;
$$;

create or replace function public.get_fortalfy_client_nutrition(
  p_client_id uuid,
  p_from date,
  p_to date
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller_id uuid := auth.uid();
  meal_rows jsonb;
  water_rows jsonb;
  food_order_rows jsonb;
  water_goal integer;
begin
  if caller_id is null then
    raise exception 'Authentication is required' using errcode = '42501';
  end if;
  if p_client_id is null or p_from is null or p_to is null
     or p_to < p_from or p_to - p_from > 30 then
    raise exception 'A valid reporting period of up to 31 days is required' using errcode = '22023';
  end if;
  if not public.is_fortalfy_plan_client(caller_id, p_client_id, 'nutricionista') then
    raise exception 'The client is not linked to this approved nutritionist' using errcode = '42501';
  end if;

  select coalesce(jsonb_agg(entry.value order by entry.value ->> 'date', entry.value ->> 'time'), '[]'::jsonb)
    into meal_rows
  from public.fortalfy_activity activity
  cross join lateral jsonb_array_elements(activity.meal_entries) as entry(value)
  where activity.user_id = p_client_id
    and entry.value ->> 'date' between p_from::text and p_to::text;

  select coalesce(jsonb_agg(jsonb_build_object(
      'id', entry.id,
      'amountMl', entry.amount_ml,
      'date', to_char(entry.recorded_at at time zone 'America/Fortaleza', 'YYYY-MM-DD'),
      'time', to_char(entry.recorded_at at time zone 'America/Fortaleza', 'HH24:MI')
    ) order by entry.recorded_at), '[]'::jsonb)
    into water_rows
  from public.fortalfy_water_entries entry
  where entry.user_id = p_client_id
    and (entry.recorded_at at time zone 'America/Fortaleza')::date between p_from and p_to;

  select coalesce(jsonb_agg(jsonb_build_object(
      'id', item.id,
      'orderId', order_row.id,
      'name', item.product_name_snapshot,
      'quantity', item.quantity,
      'date', to_char(order_row.delivered_at at time zone 'America/Fortaleza', 'YYYY-MM-DD'),
      'time', to_char(order_row.delivered_at at time zone 'America/Fortaleza', 'HH24:MI'),
      'nutritionSnapshot', item.nutrition_snapshot
    ) order by order_row.delivered_at, item.created_at), '[]'::jsonb)
    into food_order_rows
  from public.food_orders order_row
  join public.food_order_items item on item.order_id = order_row.id
  where order_row.customer_id = p_client_id
    and order_row.status = 'delivered'
    and (order_row.delivered_at at time zone 'America/Fortaleza')::date between p_from and p_to;

  select plan.daily_water_goal_ml into water_goal
  from public.weekly_nutrition_plans plan
  where plan.professional_id = caller_id
    and plan.client_id = p_client_id
    and plan.week_start <= p_to
  order by plan.week_start desc
  limit 1;

  return jsonb_build_object(
    'clientId', p_client_id,
    'from', p_from,
    'to', p_to,
    'dailyWaterGoalMl', water_goal,
    'mealEntries', meal_rows,
    'waterEntries', water_rows,
    'foodOrders', food_order_rows
  );
end;
$$;

revoke all on function public.record_fortalfy_water(integer) from public, anon;
revoke all on function public.get_fortalfy_nutrition_tracking() from public, anon;
revoke all on function public.get_fortalfy_client_nutrition(uuid, date, date) from public, anon;
grant execute on function public.record_fortalfy_water(integer) to authenticated;
grant execute on function public.get_fortalfy_nutrition_tracking() to authenticated;
grant execute on function public.get_fortalfy_client_nutrition(uuid, date, date) to authenticated;

commit;
