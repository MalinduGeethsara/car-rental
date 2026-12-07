-- DriveNow database. Run once in Supabase: Dashboard → SQL Editor → New query → paste → Run.
-- Safe to re-run: it only creates what is missing and replaces the functions.
--
-- Who can do what:
--   Visitors (anon key)  → can only call busy_cars() and create_booking(). They can never read bookings.
--   Admins (logged in and listed in public.admins) → read and update everything.

-- ───────────── Tables ─────────────

-- How many vehicles of each model you own. car_id matches the id in src/data/cars.js
create table if not exists public.fleet_stock (
  car_id int primary key,
  units  int not null default 1 check (units >= 0)
);
insert into public.fleet_stock (car_id, units)
values (1, 1), (2, 1), (3, 1), (4, 1), (5, 1), (6, 1), (7, 1), (8, 1)
on conflict (car_id) do nothing;

create table if not exists public.bookings (
  id              uuid primary key default gen_random_uuid(),
  ref             text unique not null default ('DN-' || upper(substr(md5(random()::text), 1, 6))),
  car_id          int  not null,
  car_name        text not null,
  pickup          date not null,
  dropoff         date not null,
  location        text not null,
  return_location text not null,
  driver          text not null check (driver in ('self', 'driver')),
  extras          text[] not null default '{}',
  name            text not null check (char_length(name) between 2 and 100),
  phone           text not null check (char_length(phone) between 6 and 30),
  email           text check (email is null or char_length(email) <= 200),
  notes           text check (notes is null or char_length(notes) <= 1000),
  estimate        int  not null check (estimate >= 0),
  status          text not null default 'pending' check (status in ('pending', 'confirmed', 'cancelled')),
  created_at      timestamptz not null default now(),
  check (dropoff >= pickup)
);
create index if not exists bookings_car_dates on public.bookings (car_id, pickup, dropoff);

-- Dates a model can't be rented (servicing, private use, booked by phone, …)
create table if not exists public.blocks (
  id         bigint generated always as identity primary key,
  car_id     int  not null,
  from_date  date not null,
  to_date    date not null check (to_date >= from_date),
  note       text,
  created_at timestamptz not null default now()
);

-- Supabase Auth users who may use the admin page
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

-- ───────────── Security (row level security) ─────────────

alter table public.fleet_stock enable row level security;
alter table public.bookings    enable row level security;
alter table public.blocks      enable row level security;
alter table public.admins      enable row level security;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid())
$$;

drop policy if exists "admin all" on public.fleet_stock;
create policy "admin all" on public.fleet_stock for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admin all" on public.bookings;
create policy "admin all" on public.bookings    for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admin all" on public.blocks;
create policy "admin all" on public.blocks      for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "read own" on public.admins;
create policy "read own" on public.admins for select to authenticated using (user_id = auth.uid());

-- Newer Supabase projects don't expose new tables to the API automatically.
-- Signed-in users may reach the tables; the policies above limit them to admins.
-- Visitors (anon) get no table access at all, only the two functions below.
grant select on public.admins to authenticated;
grant select, insert, update, delete on public.bookings, public.blocks, public.fleet_stock to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- ───────────── Public functions ─────────────

-- Models that cannot be rented for any day from p_from to p_to (inclusive).
-- Busy when a block overlaps, or when confirmed bookings overlapping the range use up every unit.
-- (Counting all overlapping bookings is cautious: it may call a model busy when two bookings don't overlap each other.)
create or replace function public.busy_cars(p_from date, p_to date) returns setof int
language sql stable security definer set search_path = public as $$
  select s.car_id
  from public.fleet_stock s
  where exists (
          select 1 from public.blocks b
          where b.car_id = s.car_id
            and daterange(b.from_date, b.to_date, '[]') && daterange(p_from, p_to, '[]'))
     or (select count(*) from public.bookings k
         where k.car_id = s.car_id and k.status = 'confirmed'
           and daterange(k.pickup, k.dropoff, '[]') && daterange(p_from, p_to, '[]')) >= s.units
$$;

-- Saves a booking request (status 'pending') and returns its reference, e.g. 'DN-3F9A1C'.
create or replace function public.create_booking(b jsonb) returns text
language plpgsql security definer set search_path = public as $$
declare
  v_pickup  date := (b->>'pickup')::date;
  v_dropoff date := (b->>'dropoff')::date;
  v_car     int  := (b->>'car_id')::int;
  v_ref     text;
begin
  -- a day of slack for visitors in time zones ahead of the server (UTC)
  if v_pickup < current_date - 1 or v_dropoff < v_pickup or v_dropoff > current_date + 730 then
    raise exception 'invalid_dates';
  end if;
  if v_car in (select public.busy_cars(v_pickup, v_dropoff)) then
    raise exception 'not_available';
  end if;
  -- simple spam guard: at most 5 requests per phone number per hour
  if (select count(*) from public.bookings
      where phone = b->>'phone' and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'too_many_requests';
  end if;

  insert into public.bookings (car_id, car_name, pickup, dropoff, location, return_location, driver,
                               extras, name, phone, email, notes, estimate)
  values (v_car, b->>'car_name', v_pickup, v_dropoff, b->>'location', b->>'return_location', b->>'driver',
          coalesce(array(select jsonb_array_elements_text(b->'extras')), '{}'),
          trim(b->>'name'), trim(b->>'phone'), nullif(trim(b->>'email'), ''), nullif(trim(b->>'notes'), ''),
          (b->>'estimate')::int)
  returning ref into v_ref;
  return v_ref;
end
$$;

-- "Check my booking": returns one booking when both the reference and the phone number match.
-- Phone numbers are compared by digits only, and by the last 9 digits so '+94 77 123 4567' matches '077 123 4567'.
-- Returns no personal details beyond what the customer already entered.
create or replace function public.lookup_booking(p_ref text, p_phone text)
returns table (ref text, car_id int, car_name text, pickup date, dropoff date, location text, return_location text,
               driver text, extras text[], estimate int, status text, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select b.ref, b.car_id, b.car_name, b.pickup, b.dropoff, b.location, b.return_location,
         b.driver, b.extras, b.estimate, b.status, b.created_at
  from public.bookings b
  where b.ref = upper(trim(p_ref))
    and length(regexp_replace(p_phone, '\D', '', 'g')) >= 6
    and right(regexp_replace(b.phone, '\D', '', 'g'), 9) = right(regexp_replace(p_phone, '\D', '', 'g'), 9)
  limit 1
$$;

revoke all on function public.lookup_booking(text, text) from public;
grant execute on function public.lookup_booking(text, text) to anon, authenticated;

revoke all on function public.busy_cars(date, date)  from public;
revoke all on function public.create_booking(jsonb)  from public;
grant execute on function public.busy_cars(date, date) to anon, authenticated;
grant execute on function public.create_booking(jsonb) to anon, authenticated;
