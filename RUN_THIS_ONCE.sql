-- LifeLink BD: all new database changes. Run this whole file once in Supabase SQL Editor.
begin;
-- Run once in the Supabase SQL editor.
-- 1. Requests need a saved contact number (not Supabase phone verification).
create or replace function create_request(p_abo text, p_rh text, p_component text, p_units int,
  p_hospital text, p_area text, p_district text, p_lat float8, p_lng float8, p_needed_by timestamptz)
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare rid uuid;
begin
  if not exists (select 1 from contacts where user_id = auth.uid()) then raise exception 'PHONE_NUMBER_REQUIRED'; end if;
  if p_needed_by is null or p_needed_by not between now() and now() + interval '30 days' then raise exception 'INVALID_DATE'; end if;
  perform pg_advisory_xact_lock(hashtext(auth.uid()::text));
  if (select count(*) from blood_requests where requester = auth.uid() and created_at > now() - interval '1 day') >= 3 then
    raise exception 'DAILY_LIMIT'; end if;
  if exists (select 1 from blood_requests where requester = auth.uid() and abo = p_abo and rh = p_rh
      and component = p_component and lower(hospital) = lower(trim(p_hospital))
      and status <> 'cancelled' and needed_by > now()) then raise exception 'DUPLICATE_REQUEST'; end if;
  insert into blood_requests (requester,abo,rh,component,units,hospital,area,district,lat,lng,needed_by)
  values (auth.uid(),p_abo,p_rh,p_component,p_units,trim(p_hospital),p_area,p_district,p_lat,p_lng,p_needed_by)
  returning id into rid;
  perform match_donors(rid);
  return rid;
end $$;

-- 2. Rounded nearby donor count (0, 1 = fewer than 5, else steps of 5).
create or replace function donor_count(p_abo text, p_rh text, p_component text, p_lat float8, p_lng float8, p_km int)
returns int language sql stable security definer set search_path = public, pg_temp as $$
  select case when n = 0 then 0 when n < 5 then 1 else (n/5*5)::int end from (
    select count(*) n from donor_profiles d, app_settings s
    where auth.uid() is not null and exists (select 1 from contacts where user_id = auth.uid())
      and d.user_id <> auth.uid() and d.available and d.consent_alerts
      and compatible(p_component, d.abo, d.rh, p_abo, p_rh)
      and not exists (select 1 from blocked b where b.user_id = d.user_id)
      and (d.resume_on is null or d.resume_on <= current_date)
      and (d.last_donation is null or d.last_donation <= current_date - s.donation_interval_days)
      and 111 * sqrt((d.lat - p_lat)^2 + ((d.lng - p_lng) * 0.92)^2) <= greatest(3, least(p_km, 15))) x
$$;
revoke execute on function donor_count(text,text,text,float8,float8,int) from public, anon;
grant execute on function donor_count(text,text,text,float8,float8,int) to authenticated;

-- 3. Exact hospital pins, filled in by an admin with checked coordinates.
create table if not exists hospital_pins (name text primary key, lat float8 not null, lng float8 not null);
alter table hospital_pins enable row level security;
drop policy if exists pins_read on hospital_pins;
create policy pins_read on hospital_pins for select using (true);
drop policy if exists pins_admin on hospital_pins;
create policy pins_admin on hospital_pins for all using (is_admin()) with check (is_admin());
grant select on hospital_pins to anon, authenticated;
-- Run after 020. Exact location is opt-in: a row exists only if the donor saved one.
create table if not exists donor_pins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  lat float8 not null check (lat between 23.5 and 24.1), lng float8 not null check (lng between 90 and 90.7));
alter table donor_pins enable row level security;
drop policy if exists own_pin on donor_pins;
create policy own_pin on donor_pins for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update, delete on donor_pins to authenticated;

create or replace function search_radar(rid uuid) returns json
language sql security definer set search_path = public, pg_temp as $$
  select json_build_object('hospital', r.hospital, 'lat', r.lat, 'lng', r.lng, 'radius', r.radius_km,
    'active', r.status <> 'cancelled' and r.needed_by > now(),
    'notified', (select count(*) from request_matches where request_id = rid),
    'donors', (select coalesce(json_agg(json_build_object(
        'lat', coalesce(p.lat, d.lat::float8), 'lng', coalesce(p.lng, d.lng::float8), 'km', m.distance_km,
        'accepted', m.response = 'accepted',
        'name', case when m.response = 'accepted' then d.display_name end,
        'phone', case when m.response = 'accepted' then '+88' || c.phone end)), '[]')
      from request_matches m join donor_profiles d on d.user_id = m.donor
      left join donor_pins p on p.user_id = m.donor
      left join contacts c on c.user_id = m.donor
      where m.request_id = rid and m.response <> 'declined'
        and r.status <> 'cancelled' and r.needed_by > now()))
  from blood_requests r where r.id = rid and r.requester = auth.uid()
$$;
create table if not exists blood_banks (
  id bigint generated always as identity primary key, name text not null, area text not null,
  address text, phone text not null, hours text, source_url text,
  checked_on date, visible boolean not null default false,
  check (not visible or checked_on is not null));
create table if not exists blood_bank_reports (
  id bigint generated always as identity primary key,
  bank_id bigint not null references blood_banks(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(), unique (bank_id, user_id));
alter table blood_banks enable row level security;
alter table blood_bank_reports enable row level security;
drop policy if exists bb_read on blood_banks;
create policy bb_read on blood_banks for select using (visible or is_admin());
drop policy if exists bb_admin on blood_banks;
create policy bb_admin on blood_banks for all to authenticated using (is_admin()) with check (is_admin());
drop policy if exists br_add on blood_bank_reports;
create policy br_add on blood_bank_reports for insert to authenticated with check (user_id = auth.uid());
drop policy if exists br_admin on blood_bank_reports;
create policy br_admin on blood_bank_reports for select to authenticated using (is_admin());
grant select on blood_banks to anon, authenticated;
grant insert, update, delete on blood_banks to authenticated;
grant select, insert on blood_bank_reports to authenticated;

-- Starting list from the organisations' own websites, hidden until you call and confirm.
insert into blood_banks (name, area, address, phone, source_url) select * from (values
 ('Quantum Voluntary Blood Donation Program','Shantinagar','31/V Shilpacharya Zainul Abedin Sarak, Shantinagar','01714010869','https://quantummethod.org.bd/en/contacts'),
 ('Red Crescent Blood Center','Mohammadpur','7/5 Aurangzeb Road, Mohammadpur','01811458537','https://bdrcs.org/donate-blood/'),
 ('Holy Family Red Crescent Blood Center','Eskaton','1 Eskaton Garden Road','01811458536','https://bdrcs.org/donate-blood/')
) v where not exists (select 1 from blood_banks);
-- Run after 022. Lists unchecked entries too; the page labels them.
alter table blood_banks add column if not exists lat float8, add column if not exists lng float8;
alter table blood_banks drop constraint if exists blood_banks_check;
alter table blood_banks alter column visible set default true;
update blood_banks set visible = true;
commit;
