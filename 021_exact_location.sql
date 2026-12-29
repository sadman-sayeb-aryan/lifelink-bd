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
