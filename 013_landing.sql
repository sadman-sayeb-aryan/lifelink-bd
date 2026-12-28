-- Public, read-only figures. No names, phones, ids or coordinates.
create or replace function landing_stats() returns json language sql security definer set search_path = public, pg_temp as $$
  select json_build_object(
    'donors', (select count(*) from donor_profiles),
    'verified', (select count(*) from donor_profiles where verified),
    'fulfilled', (select count(*) from blood_requests r where r.fulfilled_at is not null
       or (select count(*) from donations d where d.request_id = r.id) >= r.units),
    'emergencies', (select count(*) from blood_requests where priority <> 'normal' and status <> 'cancelled' and needed_by > now()),
    'areas', (select count(distinct area) from donor_profiles))
$$;
create or replace function landing_requests() returns table
 (grp text, hospital text, area text, units int, priority text, status text, needed_by timestamptz)
language sql security definer set search_path = public, pg_temp as $$
  select abo || rh, hospital, area, units, priority, status, needed_by from blood_requests
  where status <> 'cancelled' and needed_by > now()
  order by array_position(array['critical','urgent','normal'], priority), needed_by limit 6
$$;
grant execute on function landing_stats(), landing_requests() to anon, authenticated;
