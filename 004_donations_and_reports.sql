-- Safe to run whether or not the earlier admin file was run
drop trigger if exists t_donor on donor_profiles;
drop trigger if exists t_phone on contacts;

create table if not exists reports (
  id bigint generated always as identity primary key,
  reporter uuid not null references auth.users on delete cascade,
  request_id uuid not null references blood_requests on delete cascade,
  reason text not null check (char_length(reason) between 5 and 500),
  open boolean not null default true,
  created_at timestamptz not null default now(),
  unique (reporter, request_id)
);
create table if not exists donations (
  request_id uuid references blood_requests on delete cascade,
  donor uuid references donor_profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key (request_id, donor)
);
alter table reports enable row level security;
alter table donations enable row level security;

create or replace function report_request(rid uuid, why text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform 1 from blood_requests where id = rid for update;
  if not exists (select 1 from blood_requests where id = rid and requester = auth.uid())
     and not exists (select 1 from request_matches where request_id = rid and donor = auth.uid()) then
    raise exception 'NOT_ALLOWED';
  end if;
  insert into reports (reporter, request_id, reason) values (auth.uid(), rid, trim(why));
  if (select count(*) from reports where request_id = rid) >= 3 then
    update blood_requests set status = 'cancelled' where id = rid and status <> 'cancelled';
    if found then
      insert into notifications (user_id, request_id, kind)
      select donor, rid, 'request_cancelled' from request_matches where request_id = rid;
    end if;
  end if;
end $$;

create or replace function confirm_donation(rid uuid, p_donor uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform 1 from blood_requests where id = rid and requester = auth.uid()
    and status <> 'cancelled' and needed_by > now() - interval '7 days' for update;
  if not found or not exists (select 1 from request_matches
      where request_id = rid and donor = p_donor and response = 'accepted') then
    raise exception 'NOT_ALLOWED';
  end if;
  perform 1 from donor_profiles where user_id = p_donor for update;
  if exists (select 1 from donations d, app_settings s where d.donor = p_donor
      and d.created_at > now() - make_interval(days => s.donation_interval_days)) then
    raise exception 'DONATION_ALREADY_RECORDED';
  end if;
  insert into donations (request_id, donor) values (rid, p_donor);
  update donor_profiles set last_donation = current_date where user_id = p_donor;
  update blood_requests set needed_by = least(needed_by, now())
  where id = rid and units <= (select count(*) from donations where request_id = rid);
end $$;

create or replace function my_donations() returns bigint
language sql security definer set search_path = public, pg_temp as $$
  select count(*) from donations where donor = auth.uid()
$$;

create or replace function request_status(rid uuid) returns json
language sql security definer set search_path = public, pg_temp as $$
  select json_build_object(
    'status', case when r.status = 'cancelled' then 'cancelled'
      when (select count(*) from donations where request_id = rid) >= r.units then 'completed'
      when r.needed_by <= now() then 'expired' else r.status end,
    'notified', (select count(*) from request_matches where request_id = rid),
    'responses', (select count(*) from request_matches where request_id = rid and response <> 'pending'),
    'accepted', case when r.status <> 'cancelled' and r.needed_by > now() - interval '7 days' then
      (select coalesce(json_agg(json_build_object('id', d.user_id, 'name', d.display_name,
          'phone', '+88' || c.phone, 'distance_km', m.distance_km,
          'count', (select count(*) from donations x where x.donor = d.user_id),
          'donated', exists (select 1 from donations x where x.donor = d.user_id and x.request_id = rid))), '[]')
       from request_matches m
       join donor_profiles d on d.user_id = m.donor
       join contacts c on c.user_id = m.donor
       where m.request_id = rid and m.response = 'accepted')
      else '[]'::json end)
  from blood_requests r where r.id = rid and r.requester = auth.uid()
$$;

revoke execute on function report_request(uuid,text), confirm_donation(uuid,uuid), my_donations()
  from public, anon;
grant execute on function report_request(uuid,text), confirm_donation(uuid,uuid), my_donations()
  to authenticated;
