create or replace function request_pin(rid uuid) returns json
language sql security definer set search_path = public, pg_temp as $$
  select json_build_object('lat', lat, 'lng', lng) from blood_requests r
  where r.id = rid and (r.requester = auth.uid() or exists (
    select 1 from request_matches m where m.request_id = rid and m.donor = auth.uid()))
$$;
revoke execute on function request_pin(uuid) from public, anon;
grant execute on function request_pin(uuid) to authenticated;
