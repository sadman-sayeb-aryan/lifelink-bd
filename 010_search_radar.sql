create or replace function search_radar(rid uuid) returns json
language sql security definer set search_path = public, pg_temp as $$
  select json_build_object('hospital', r.hospital, 'lat', r.lat, 'lng', r.lng,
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
revoke execute on function search_radar(uuid) from public, anon;
grant execute on function search_radar(uuid) to authenticated;
