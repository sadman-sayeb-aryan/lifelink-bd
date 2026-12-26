-- Run once in the Supabase SQL editor, after 007.
create table profiles (user_id uuid primary key references auth.users on delete cascade,
  full_name text check (char_length(full_name) <= 80), area text check (char_length(area) <= 80),
  emergency_contact text check (emergency_contact = '' or emergency_contact ~ '^01[3-9][0-9]{8}$'));
alter table profiles enable row level security;
create policy own_profile on profiles using (user_id = auth.uid()) with check (user_id = auth.uid());
alter table donor_profiles add resume_on date;
alter table request_matches add share_lat numeric(8,5), add share_lng numeric(8,5);
create table audit_log (at timestamptz not null default now(), actor uuid, action text, target uuid);
alter table audit_log enable row level security;

create function log_admin() returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare j jsonb = to_jsonb(coalesce(new, old));
begin
  if exists (select 1 from admins where user_id = auth.uid()) then
    insert into audit_log (actor, action, target)
    values (auth.uid(), tg_table_name || ' ' || lower(tg_op), coalesce(j->>'user_id', j->>'request_id')::uuid);
  end if;
  return null;
end $$;
create trigger a_log after update of verified on donor_profiles for each row execute function log_admin();
create trigger a_log after update of approved on orgs for each row execute function log_admin();
create trigger a_log after insert or delete on blocked for each row execute function log_admin();
create trigger a_log after update of open on reports for each row execute function log_admin();

create function pause_until(d date) returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if d is not null and d <= current_date then raise exception 'INVALID_DATE'; end if;
  update donor_profiles set resume_on = d, available = (d is null) where user_id = auth.uid();
end $$;

-- Pass nulls to stop sharing
create function share_location(rid uuid, p_lat float8, p_lng float8) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  update request_matches set share_lat = p_lat, share_lng = p_lng
  where request_id = rid and donor = auth.uid() and response = 'accepted';
  if not found then raise exception 'NOT_ALLOWED'; end if;
end $$;

create function trips() returns table (request_id uuid, hospital text, lat float8, lng float8, mine boolean, d_lat numeric, d_lng numeric)
language sql security definer set search_path = public, pg_temp as $$
  select r.id, r.hospital, r.lat::float8, r.lng::float8, m.donor = auth.uid(), m.share_lat, m.share_lng
  from request_matches m join blood_requests r on r.id = m.request_id
  where m.response = 'accepted' and r.status <> 'cancelled' and r.needed_by > now()
    and auth.uid() in (m.donor, r.requester)
$$;

create function my_data() returns json language sql security definer set search_path = public, pg_temp as $$
  select json_build_object(
    'profile', (select row_to_json(p) from profiles p where user_id = auth.uid()),
    'contact', (select row_to_json(c) from contacts c where user_id = auth.uid()),
    'donor', (select row_to_json(d) from donor_profiles d where user_id = auth.uid()),
    'requests', (select json_agg(r) from blood_requests r where requester = auth.uid()),
    'responses', (select json_agg(m) from request_matches m where donor = auth.uid()),
    'donations', (select json_agg(x) from donations x where donor = auth.uid()))
$$;

create function tidy() returns void language sql security definer set search_path = public, pg_temp as $$
  update request_matches m set share_lat = null, share_lng = null from blood_requests r
    where r.id = m.request_id and m.share_lat is not null
    and (r.needed_by < now() or r.status = 'cancelled' or m.response <> 'accepted');
  delete from notifications where created_at < now() - interval '90 days';
  update donor_profiles set available = true, resume_on = null where resume_on <= current_date;
$$;
revoke execute on function log_admin(), tidy() from public, anon, authenticated;
revoke execute on function pause_until(date), share_location(uuid,float8,float8), trips(), my_data() from public, anon;
grant execute on function pause_until(date), share_location(uuid,float8,float8), trips(), my_data() to authenticated;
select cron.schedule('tidy', '*/30 * * * *', 'select public.tidy()');
