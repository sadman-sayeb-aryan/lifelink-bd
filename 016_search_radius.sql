alter table blood_requests add column if not exists radius_km int not null default 15 check(radius_km between 1 and 15);
alter table profiles add column if not exists search_radius int check(search_radius between 1 and 15);
create or replace function set_radius() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin new.radius_km := coalesce((select search_radius from profiles where user_id=new.requester),15); return new; end $$;
drop trigger if exists request_radius on blood_requests;
create trigger request_radius before insert on blood_requests for each row execute function set_radius();
create or replace function match_donors(rid uuid) returns int
language plpgsql security definer set search_path = public, pg_temp as $$
declare n int;
begin
  with r as (select * from blood_requests where id = rid),
  near as (
    select d.user_id, d.radius_km, d.verified,
      12742 * asin(sqrt(least(1, power(sin(radians(d.lat::float8 - r.lat)/2),2) +
        cos(radians(r.lat)) * cos(radians(d.lat::float8)) * power(sin(radians(d.lng::float8 - r.lng)/2),2)))) as km
    from donor_profiles d, r, app_settings s
    where 12742 * asin(sqrt(least(1, power(sin(radians(d.lat::float8 - r.lat)/2),2) +
        cos(radians(r.lat)) * cos(radians(d.lat::float8)) * power(sin(radians(d.lng::float8 - r.lng)/2),2)))) <= r.radius_km
      and d.available and d.consent_alerts and d.user_id <> r.requester
      and not exists (select 1 from blocked b where b.user_id = d.user_id)
      and compatible(r.component, d.abo, d.rh, r.abo, r.rh)
      and (d.last_donation is null or d.last_donation <= current_date - s.donation_interval_days)
      and not exists (select 1 from request_matches m where m.donor = d.user_id
        and (m.request_id = rid or m.notified_at > now() - interval '6 hours'))
  ),
  picked as (
    insert into request_matches (request_id, donor, distance_km)
    select rid, n.user_id, round(n.km::numeric,1) from near n
    cross join lateral (select
        (count(m.responded_at) + 1.0) / (count(*) filter (where m.donor is not null) + 2) as rate,
        coalesce(avg(extract(epoch from m.responded_at - m.notified_at))/3600, 3) as hours
      from (select 1) one left join request_matches m on m.donor = n.user_id) h
    where n.km <= n.radius_km
    order by n.km + 5*(1-h.rate) + 0.5*least(h.hours,6) - case when n.verified then 3 else 0 end
    limit (select least(units * 5, 25) from r)
    returning donor
  )
  insert into notifications (user_id, request_id, kind) select donor, rid, 'blood_needed' from picked;
  get diagnostics n = row_count;
  return n;
end $$;
create or replace function search_radar(rid uuid) returns json
language sql security definer set search_path = public, pg_temp as $$
  select json_build_object('hospital', r.hospital, 'lat', r.lat, 'lng', r.lng, 'radius', r.radius_km,
    'active', r.status <> 'cancelled' and r.needed_by > now(),
    'notified', (select count(*) from request_matches where request_id = rid),
    'donors', (select coalesce(json_agg(json_build_object(
        'lat', d.lat, 'lng', d.lng, 'km', m.distance_km,
        'accepted', m.response = 'accepted',
        'name', case when m.response = 'accepted' then d.display_name end,
        'phone', case when m.response = 'accepted' then '+88' || c.phone end)), '[]')
      from request_matches m join donor_profiles d on d.user_id = m.donor
      left join contacts c on c.user_id = m.donor
      where m.request_id = rid and m.response <> 'declined'
        and r.status <> 'cancelled' and r.needed_by > now()))
  from blood_requests r where r.id = rid and r.requester = auth.uid()
$$;
