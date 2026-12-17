create or replace function public.fortalfy_update_professional_booking_status(
  p_booking_id uuid,
  p_status text
)
returns public.bookings
language plpgsql
security definer
set search_path = public
as $$
declare
  booking_row public.bookings%rowtype;
begin
  if p_status not in ('confirmada', 'recusada', 'concluida', 'cancelada') then
    raise exception 'Status de agendamento inválido.';
  end if;

  select * into booking_row
  from public.bookings
  where id = p_booking_id
    and professional_id = auth.uid();

  if not found then
    raise exception 'Agendamento não encontrado ou você não é o profissional responsável.';
  end if;

  if booking_row.status = 'solicitada' and p_status not in ('confirmada', 'recusada', 'cancelada') then
    raise exception 'Transição de status não permitida.';
  end if;
  if booking_row.status = 'confirmada' and p_status not in ('concluida', 'cancelada') then
    raise exception 'Transição de status não permitida.';
  end if;
  if booking_row.status in ('recusada', 'concluida', 'cancelada') then
    raise exception 'Este agendamento já está encerrado.';
  end if;

  update public.bookings
  set status = p_status::public.booking_status
  where id = p_booking_id
  returning * into booking_row;

  return booking_row;
end;
$$;

revoke all on function public.fortalfy_update_professional_booking_status(uuid, text) from public;
grant execute on function public.fortalfy_update_professional_booking_status(uuid, text) to authenticated;
