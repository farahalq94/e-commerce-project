-- Online payments with Tap. A class is booked only by settle_payment(), once Tap says the money was taken.
-- Safe to apply while the old website is live. The next migration closes the old, unpaid way in.

alter table public.bookings alter column price type numeric(10, 3); -- KWD has three decimals

-- One row per checkout.
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed')),
  amount numeric(10, 3) not null check (amount > 0),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  -- [{session_id, class_id, date, time, coach, price}], as priced by the server
  sessions jsonb not null check (jsonb_typeof(sessions) = 'array'),
  attendee_name text not null,
  attendee_email text not null,
  tap_charge_id text unique,
  tap_status text,
  live_mode boolean,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
create index payments_user_idx on public.payments (user_id, created_at desc);
create index payments_pending_idx on public.payments (created_at) where status = 'pending';

alter table public.bookings add column payment_id uuid references public.payments (id);
create index bookings_payment_idx on public.bookings (payment_id);

-- Money owed back. An admin sends it from the Tap dashboard, then marks it here.
create table public.refunds (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references public.payments (id),
  session_id text not null,
  class_id text not null,
  date date not null,
  time text not null,
  amount numeric(10, 3) not null check (amount > 0),
  currency text not null,
  reason text not null check (reason in ('cancelled', 'duplicate')),
  created_at timestamptz not null default now(),
  refunded_at timestamptz,
  unique (payment_id, session_id)
);

alter table public.payments enable row level security;
alter table public.refunds enable row level security;
revoke all on public.payments, public.refunds from anon, authenticated;
grant all on public.payments, public.refunds to service_role;
grant select on public.payments, public.refunds to authenticated;
grant update (refunded_at) on public.refunds to authenticated;

create policy "Payments: see own, admins see all" on public.payments for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));
create policy "Refunds: admins see" on public.refunds for select to authenticated
  using ((select private.is_admin()));
create policy "Refunds: admins mark as sent" on public.refunds for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- Records what Tap says about a charge. Safe to call any number of times, in any order.
create function public.settle_payment(
  p_payment_id uuid,
  p_charge_id text,
  p_tap_status text,
  p_amount numeric,
  p_currency text,
  p_live_mode boolean
) returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  p public.payments;
  s jsonb;
  booked uuid;
begin
  select * into p from public.payments where id = p_payment_id for update;
  if not found then
    raise exception 'Unknown payment %', p_payment_id;
  end if;
  if p.tap_charge_id is not null and p.tap_charge_id <> p_charge_id then
    raise exception 'Payment % belongs to another charge', p_payment_id;
  end if;
  if p.status = 'paid' then
    return 'paid';
  end if;

  if p_tap_status = 'CAPTURED' then
    if p_amount <> p.amount or p_currency <> p.currency then
      raise exception 'Payment % was for a different amount', p_payment_id;
    end if;
    update public.payments
      set status = 'paid', tap_charge_id = p_charge_id, tap_status = p_tap_status,
          live_mode = p_live_mode, paid_at = now()
      where id = p.id;
    for s in select * from jsonb_array_elements(p.sessions) loop
      booked := null;
      if p.user_id is not null then
        insert into public.bookings
          (user_id, session_id, class_id, date, time, coach, price, attendee_name, attendee_email, payment_id)
        values
          (p.user_id, s->>'session_id', s->>'class_id', (s->>'date')::date, s->>'time', s->>'coach',
           (s->>'price')::numeric, p.attendee_name, p.attendee_email, p.id)
        on conflict (user_id, session_id) do nothing
        returning id into booked;
      end if;
      -- Paid twice for one class (say, from two tabs): the second payment is owed back.
      if booked is null then
        insert into public.refunds (payment_id, session_id, class_id, date, time, amount, currency, reason)
        values (p.id, s->>'session_id', s->>'class_id', (s->>'date')::date, s->>'time',
                (s->>'price')::numeric, p.currency, 'duplicate')
        on conflict do nothing;
      end if;
      delete from public.cart_items where user_id = p.user_id and session_id = s->>'session_id';
    end loop;
    return 'paid';
  end if;

  if p_tap_status in ('ABANDONED', 'CANCELLED', 'FAILED', 'DECLINED', 'RESTRICTED', 'VOID', 'TIMEDOUT') then
    update public.payments
      set status = 'failed', tap_charge_id = p_charge_id, tap_status = p_tap_status, live_mode = p_live_mode
      where id = p.id;
    return 'failed';
  end if;

  -- Not decided yet
  update public.payments
    set tap_charge_id = p_charge_id, tap_status = p_tap_status, live_mode = p_live_mode
    where id = p.id;
  return p.status;
end;
$$;
revoke all on function public.settle_payment(uuid, text, text, numeric, text, boolean) from public, anon, authenticated;
grant execute on function public.settle_payment(uuid, text, text, numeric, text, boolean) to service_role;

-- Cancelling a paid class before it starts makes a refund due.
create function public.booking_cancelled()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.payment_id is not null and old.price > 0
     and (old.date + old.time::time) at time zone 'Asia/Kuwait' > now() then
    insert into public.refunds (payment_id, session_id, class_id, date, time, amount, currency, reason)
    select old.payment_id, old.session_id, old.class_id, old.date, old.time, old.price, p.currency, 'cancelled'
    from public.payments p where p.id = old.payment_id
    on conflict do nothing;
  end if;
  return old;
end;
$$;
revoke all on function public.booking_cancelled() from public, anon, authenticated;
create trigger bookings_refund_when_cancelled
  after delete on public.bookings
  for each row execute function public.booking_cancelled();
