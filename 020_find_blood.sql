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
