-- Phase 1-2 core. Run in the Supabase SQL editor on a NEW project.
-- Requires Auth > Phone with an SMS provider (for OTP).
-- Clients call: create_request, notify_more, respond_to_request,
--   incoming_requests, request_status, cancel_request.
-- Compatibility and donation interval MUST be reviewed by a transfusion specialist.

create table app_settings (
  id boolean primary key default true check (id),
  donation_interval_days int not null default 120
);
insert into app_settings default values;

create table donor_profiles (
  user_id uuid primary key references auth.users on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 60),
  abo text not null check (abo in ('A','B','AB','O')),
  rh text not null check (rh in ('+','-')),
  district text not null,
  area text not null,
  lat numeric(4,2) not null check (lat between 20 and 27),  -- ~1 km, never exact
  lng numeric(4,2) not null check (lng between 88 and 93),
  radius_km int not null default 10 check (radius_km between 1 and 100),
  last_donation date check (last_donation <= current_date),
  available boolean not null default false,
  consent_alerts boolean not null default false,
  verified boolean not null default false  -- admin only
);

create table blood_requests (
  id uuid primary key default gen_random_uuid(),
  requester uuid not null references auth.users on delete cascade,
  abo text not null check (abo in ('A','B','AB','O')),
  rh text not null check (rh in ('+','-')),
  component text not null check (component in ('whole','red_cells','platelets','plasma')),
  units int not null check (units between 1 and 10),
  hospital text not null check (char_length(hospital) between 3 and 150),
  area text not null,
  district text not null,
  lat double precision not null check (lat between 20 and 27),
  lng double precision not null check (lng between 88 and 93),
  needed_by timestamptz not null,
  status text not null default 'open' check (status in ('open','accepted','cancelled')),
  last_batch timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index on blood_requests (requester, created_at);

create table request_matches (
  request_id uuid references blood_requests on delete cascade,
  donor uuid references donor_profiles on delete cascade,
  distance_km numeric(5,1) not null,
  response text not null default 'pending' check (response in ('pending','accepted','declined')),
  notified_at timestamptz not null default now(),
  primary key (request_id, donor)   -- no duplicate alerts
);
create index on request_matches (donor, notified_at);

create table notifications (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  request_id uuid not null references blood_requests on delete cascade,
  kind text not null check (kind in ('blood_needed','donor_accepted','donor_withdrew','request_cancelled')),
  created_at timestamptz not null default now()
);

alter table app_settings enable row level security;
alter table donor_profiles enable row level security;
alter table blood_requests enable row level security;
alter table request_matches enable row level security;
alter table notifications enable row level security;

create policy own_select on donor_profiles for select using (user_id = auth.uid());
create policy own_insert on donor_profiles for insert with check (user_id = auth.uid());
create policy own_update on donor_profiles for update
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own_requests on blood_requests for select using (requester = auth.uid());
create policy own_notes on notifications for select using (user_id = auth.uid());

-- Stop users marking themselves verified
revoke insert, update on donor_profiles from anon, authenticated;
grant insert (user_id,display_name,abo,rh,district,area,lat,lng,radius_km,last_donation,available,consent_alerts),
      update (display_name,abo,rh,district,area,lat,lng,radius_km,last_donation,available,consent_alerts)
  on donor_profiles to authenticated;

alter publication supabase_realtime add table notifications;

create function compatible(comp text, d_abo text, d_rh text, r_abo text, r_rh text)
returns boolean language sql immutable as $$
  select case comp
    when 'red_cells' then
      (d_abo = 'O' or d_abo = r_abo or r_abo = 'AB') and (r_rh = '+' or d_rh = '-')
    when 'plasma' then
      d_abo = 'AB' or d_abo = r_abo or r_abo = 'O'
    else  -- whole blood and platelets: conservative ABO-identical
      d_abo = r_abo and (r_rh = '+' or d_rh = '-')
  end
$$;

-- Internal: alerts the nearest next batch of potential donors
create function match_donors(rid uuid) returns int
language plpgsql security definer set search_path = public, pg_temp as $$
declare n int;
begin
  with r as (select * from blood_requests where id = rid),
  near as (
    select d.user_id, d.radius_km,
      12742 * asin(sqrt(least(1,
        power(sin(radians(d.lat::float8 - r.lat)/2),2) +
        cos(radians(r.lat)) * cos(radians(d.lat::float8)) *
        power(sin(radians(d.lng::float8 - r.lng)/2),2)))) as km
    from donor_profiles d, r, app_settings s
    where d.available and d.consent_alerts
      and d.user_id <> r.requester
      and compatible(r.component, d.abo, d.rh, r.abo, r.rh)
      and (d.last_donation is null
           or d.last_donation <= current_date - s.donation_interval_days)
      and not exists (select 1 from request_matches m where m.donor = d.user_id
           and (m.request_id = rid or m.notified_at > now() - interval '6 hours'))
  ),
  picked as (
    insert into request_matches (request_id, donor, distance_km)
    select rid, user_id, round(km::numeric,1) from near
    where km <= radius_km order by km
    limit (select least(units * 5, 25) from r)
    returning donor
  )
  insert into notifications (user_id, request_id, kind)
  select donor, rid, 'blood_needed' from picked;
  get diagnostics n = row_count;
  return n;
end $$;

create function create_request(p_abo text, p_rh text, p_component text, p_units int,
  p_hospital text, p_area text, p_district text,
  p_lat float8, p_lng float8, p_needed_by timestamptz)
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare rid uuid;
begin
  if not exists (select 1 from auth.users where id = auth.uid()
      and phone_confirmed_at is not null and phone ~ '^8801[3-9][0-9]{8}$') then
    raise exception 'VERIFIED_BD_PHONE_REQUIRED';
  end if;
  if p_needed_by is null or p_needed_by not between now() and now() + interval '30 days' then
    raise exception 'INVALID_DATE';
  end if;
  perform pg_advisory_xact_lock(hashtext(auth.uid()::text));
  if (select count(*) from blood_requests
      where requester = auth.uid() and created_at > now() - interval '1 day') >= 3 then
    raise exception 'DAILY_LIMIT';
  end if;
  if exists (select 1 from blood_requests where requester = auth.uid()
      and abo = p_abo and rh = p_rh and component = p_component
      and lower(hospital) = lower(trim(p_hospital))
      and status <> 'cancelled' and needed_by > now()) then
    raise exception 'DUPLICATE_REQUEST';
  end if;
  insert into blood_requests (requester,abo,rh,component,units,hospital,area,district,lat,lng,needed_by)
  values (auth.uid(),p_abo,p_rh,p_component,p_units,trim(p_hospital),p_area,p_district,p_lat,p_lng,p_needed_by)
  returning id into rid;
  perform match_donors(rid);
  return rid;
end $$;

create function notify_more(rid uuid) returns int
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  update blood_requests set last_batch = now()
  where id = rid and requester = auth.uid() and status <> 'cancelled'
    and needed_by > now() and last_batch < now() - interval '15 minutes';
  if not found then raise exception 'NOT_ALLOWED_YET'; end if;
  return match_donors(rid);
end $$;

-- Accepting means consenting to share name and phone with this requester
create function respond_to_request(rid uuid, accept boolean) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare r blood_requests; old text;
begin
  select * into r from blood_requests where id = rid for update;
  select response into old from request_matches where request_id = rid and donor = auth.uid();
  if old is null or r.status = 'cancelled' or r.needed_by <= now() or old = 'declined' then
    raise exception 'REQUEST_UNAVAILABLE';
  end if;
  update request_matches set response = case when accept then 'accepted' else 'declined' end
  where request_id = rid and donor = auth.uid();
  update blood_requests set status = case when exists (select 1 from request_matches
      where request_id = rid and response = 'accepted') then 'accepted' else 'open' end
  where id = rid;
  if accept and old <> 'accepted' then
    insert into notifications (user_id,request_id,kind) values (r.requester,rid,'donor_accepted');
  elsif not accept and old = 'accepted' then
    insert into notifications (user_id,request_id,kind) values (r.requester,rid,'donor_withdrew');
  end if;
end $$;

create function incoming_requests()
returns table (request_id uuid, abo text, rh text, component text, units int,
  hospital text, area text, district text, needed_by timestamptz,
  distance_km numeric, my_response text)
language sql security definer set search_path = public, pg_temp as $$
  select r.id, r.abo, r.rh, r.component, r.units, r.hospital, r.area, r.district,
         r.needed_by, m.distance_km, m.response
  from request_matches m join blood_requests r on r.id = m.request_id
  where m.donor = auth.uid() and r.status <> 'cancelled' and r.needed_by > now()
  order by r.needed_by
$$;

create function request_status(rid uuid) returns json
language sql security definer set search_path = public, pg_temp as $$
  select json_build_object(
    'status', case when r.status <> 'cancelled' and r.needed_by <= now()
                   then 'expired' else r.status end,
    'notified', (select count(*) from request_matches where request_id = rid),
    'responses', (select count(*) from request_matches where request_id = rid and response <> 'pending'),
    'accepted', case when r.status <> 'cancelled' and r.needed_by > now() then
      (select coalesce(json_agg(json_build_object('name', d.display_name,
          'phone', '+' || u.phone, 'distance_km', m.distance_km, 'verified', d.verified)), '[]')
       from request_matches m
       join donor_profiles d on d.user_id = m.donor
       join auth.users u on u.id = m.donor
       where m.request_id = rid and m.response = 'accepted'
         and u.phone_confirmed_at is not null)
      else '[]'::json end)
  from blood_requests r where r.id = rid and r.requester = auth.uid()
$$;

create function cancel_request(rid uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  update blood_requests set status = 'cancelled'
  where id = rid and requester = auth.uid() and status <> 'cancelled';
  if not found then raise exception 'NOT_ALLOWED'; end if;
  insert into notifications (user_id,request_id,kind)
  select donor, rid, 'request_cancelled' from request_matches
  where request_id = rid and response <> 'declined';
end $$;

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function
  create_request(text,text,text,int,text,text,text,float8,float8,timestamptz),
  notify_more(uuid), respond_to_request(uuid,boolean), incoming_requests(),
  request_status(uuid), cancel_request(uuid)
  to authenticated;
