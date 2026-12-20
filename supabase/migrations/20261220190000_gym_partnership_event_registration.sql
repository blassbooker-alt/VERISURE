alter table public.gym_partnership_events
  add column if not exists max_participants integer;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'gym_partnership_events_max_participants_check'
      and conrelid = 'public.gym_partnership_events'::regclass
  ) then
    alter table public.gym_partnership_events
      add constraint gym_partnership_events_max_participants_check
      check (max_participants is null or max_participants > 0);
  end if;
end;
$$;

create table if not exists public.gym_partnership_event_registrations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.gym_partnership_events(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'registered' check (status in ('registered','cancelled')),
  registered_at timestamptz not null default now(),
  cancelled_at timestamptz,
  unique(event_id, user_id),
  check (
    (status = 'registered' and cancelled_at is null)
    or (status = 'cancelled' and cancelled_at is not null)
  )
);

create index if not exists gym_partnership_event_registrations_event_status_idx
  on public.gym_partnership_event_registrations(event_id, status, registered_at);
create index if not exists gym_partnership_event_registrations_user_idx
  on public.gym_partnership_event_registrations(user_id, registered_at desc);

create table if not exists public.gym_partnership_event_registration_audit (
  id bigint generated always as identity primary key,
  event_id uuid not null references public.gym_partnership_events(id) on delete restrict,
  user_id uuid references auth.users(id) on delete set null,
  actor_id uuid references auth.users(id) on delete set null,
  action text not null check (action in ('registered','registration_restored','cancelled')),
  created_at timestamptz not null default now()
);

create index if not exists gym_partnership_event_registration_audit_event_idx
  on public.gym_partnership_event_registration_audit(event_id, created_at desc);
create index if not exists gym_partnership_event_registration_audit_user_idx
  on public.gym_partnership_event_registration_audit(user_id, created_at desc);

alter table public.gym_partnership_event_registrations enable row level security;
alter table public.gym_partnership_event_registration_audit enable row level security;
revoke all on public.gym_partnership_event_registrations,
  public.gym_partnership_event_registration_audit from anon, authenticated;
grant select on public.gym_partnership_event_registrations,
  public.gym_partnership_event_registration_audit to authenticated;

drop policy if exists "Users read own gym event registrations" on public.gym_partnership_event_registrations;
create policy "Users read own gym event registrations"
  on public.gym_partnership_event_registrations for select to authenticated
  using (
    user_id = auth.uid()
    or coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'
  );

drop policy if exists "Users read own gym event registration history" on public.gym_partnership_event_registration_audit;
create policy "Users read own gym event registration history"
  on public.gym_partnership_event_registration_audit for select to authenticated
  using (
    user_id = auth.uid()
    or coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'
  );

create or replace view public.gym_partnership_events_public
  with (security_invoker = false, security_barrier = true) as
select e.id, e.partnership_id, g.commercial_name as academy_name, g.city, g.neighborhood,
  e.title, e.image_url, e.starts_at, e.venue, e.description, e.status,
  e.participation_info, e.registration_url, e.max_participants
from public.gym_partnership_events e
join public.gym_partnerships g on g.id = e.partnership_id
join public.profiles p on p.id = g.profile_id
where e.publication_status = 'published' and e.status in ('scheduled','realized')
  and g.status = 'active' and g.publication_status = 'published' and g.public_authorized
  and g.brand_use_authorized and g.image_use_authorized
  and (g.starts_on is null or g.starts_on <= current_date)
  and (g.ends_on is null or g.ends_on >= current_date)
  and p.kind = 'academia' and p.partner_approved_at is not null and not p.is_private;

grant select on public.gym_partnership_events_public to anon, authenticated;

create or replace function public.get_gym_partnership_event_registration_stats(p_event_ids uuid[])
returns table(event_id uuid, registered_count integer, max_participants integer, registration_open boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_event_ids is null or cardinality(p_event_ids) > 100 then
    raise exception 'Informe até 100 eventos válidos.';
  end if;

  return query
  select event.id,
    count(registration.id)::integer,
    event.max_participants,
    (
      event.status = 'scheduled'
      and event.starts_at > now()
      and event.registration_url = ''
      and (event.max_participants is null or count(registration.id) < event.max_participants)
    )
  from public.gym_partnership_events_public event
  left join public.gym_partnership_event_registrations registration
    on registration.event_id = event.id and registration.status = 'registered'
  where event.id = any(p_event_ids)
  group by event.id, event.max_participants, event.status, event.starts_at, event.registration_url;
end;
$$;
revoke all on function public.get_gym_partnership_event_registration_stats(uuid[]) from public;
grant execute on function public.get_gym_partnership_event_registration_stats(uuid[]) to anon, authenticated;

create or replace function public.register_gym_partnership_event(p_event_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  event_row public.gym_partnership_events%rowtype;
  registration_row public.gym_partnership_event_registrations%rowtype;
  registered_count integer;
  registration_action text;
begin
  if auth.uid() is null then
    raise exception 'Entre na sua conta para se inscrever.';
  end if;
  if p_event_id is null then
    raise exception 'Selecione um evento válido.';
  end if;

  select event.*
  into event_row
  from public.gym_partnership_events event
  where event.id = p_event_id
    and exists (
      select 1 from public.gym_partnership_events_public published
      where published.id = event.id
    )
  for update;

  if not found or event_row.status <> 'scheduled' or event_row.starts_at <= now() then
    raise exception 'Este evento não está disponível para inscrição.';
  end if;
  if event_row.registration_url <> '' then
    raise exception 'Este evento recebe inscrições pelo link da academia.';
  end if;

  select registration.*
  into registration_row
  from public.gym_partnership_event_registrations registration
  where registration.event_id = p_event_id and registration.user_id = auth.uid()
  for update;

  if found and registration_row.status = 'registered' then
    raise exception 'Você já está inscrito neste evento.';
  end if;

  if event_row.max_participants is not null then
    select count(*)::integer
    into registered_count
    from public.gym_partnership_event_registrations registration
    where registration.event_id = p_event_id and registration.status = 'registered';
    if registered_count >= event_row.max_participants then
      raise exception 'As vagas deste evento foram preenchidas.';
    end if;
  end if;

  if registration_row.id is not null then
    update public.gym_partnership_event_registrations
    set status = 'registered', registered_at = now(), cancelled_at = null
    where id = registration_row.id
    returning * into registration_row;
    registration_action := 'registration_restored';
  else
    insert into public.gym_partnership_event_registrations(event_id, user_id)
    values (p_event_id, auth.uid())
    returning * into registration_row;
    registration_action := 'registered';
  end if;

  insert into public.gym_partnership_event_registration_audit(event_id, user_id, actor_id, action)
  values (p_event_id, auth.uid(), auth.uid(), registration_action);

  return registration_row.id;
end;
$$;
revoke all on function public.register_gym_partnership_event(uuid) from public, anon;
grant execute on function public.register_gym_partnership_event(uuid) to authenticated;

create or replace function public.cancel_gym_partnership_event_registration(p_event_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  event_row public.gym_partnership_events%rowtype;
  registration_row public.gym_partnership_event_registrations%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Entre na sua conta para cancelar a inscrição.';
  end if;
  if p_event_id is null then
    raise exception 'Selecione um evento válido.';
  end if;

  select event.*
  into event_row
  from public.gym_partnership_events event
  where event.id = p_event_id
    and exists (
      select 1 from public.gym_partnership_events_public published
      where published.id = event.id
    )
  for update;

  if not found or event_row.status <> 'scheduled' or event_row.starts_at <= now() then
    raise exception 'As inscrições deste evento estão encerradas.';
  end if;

  update public.gym_partnership_event_registrations
  set status = 'cancelled', cancelled_at = now()
  where event_id = p_event_id and user_id = auth.uid() and status = 'registered'
  returning * into registration_row;

  if not found then
    raise exception 'Não há uma inscrição ativa para cancelar.';
  end if;

  insert into public.gym_partnership_event_registration_audit(event_id, user_id, actor_id, action)
  values (p_event_id, auth.uid(), auth.uid(), 'cancelled');

  return registration_row.id;
end;
$$;
revoke all on function public.cancel_gym_partnership_event_registration(uuid) from public, anon;
grant execute on function public.cancel_gym_partnership_event_registration(uuid) to authenticated;
