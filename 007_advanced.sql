-- Run once in the Supabase SQL editor, after 001-006.
create table if not exists contacts (
  user_id uuid primary key references auth.users on delete cascade,
  phone text not null check (phone ~ '^01[3-9][0-9]{8}$'));
alter table contacts enable row level security;
drop policy if exists own_contact on contacts;
create policy own_contact on contacts using (user_id = auth.uid()) with check (user_id = auth.uid());

create table admins (user_id uuid primary key references auth.users on delete cascade);
create table blocked (user_id uuid primary key references auth.users on delete cascade);
create table orgs (user_id uuid primary key references auth.users on delete cascade,
  name text not null check (char_length(name) between 3 and 100), approved boolean not null default false);
alter table admins enable row level security;
alter table blocked enable row level security;
alter table orgs enable row level security;

alter table request_matches add progress text check (progress in ('on_way','arrived')), add responded_at timestamptz;
alter table donor_profiles add reminded_for date;
alter table notifications alter request_id drop not null;
alter table notifications drop constraint notifications_kind_check;
alter table notifications add constraint notifications_kind_check check (kind in
 ('blood_needed','donor_accepted','donor_withdrew','request_cancelled','donor_on_way','donor_arrived','can_donate_again'));

create function on_response() returns trigger language plpgsql as $$
begin
  if new.response <> old.response then
    new.responded_at = coalesce(old.responded_at, now());
    if new.response <> 'accepted' then new.progress = null; end if;
  end if;
  return new;
end $$;
create trigger t_response before update on request_matches for each row execute function on_response();

create function stop_blocked() returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if exists (select 1 from blocked where user_id = new.requester) then raise exception 'NOT_ALLOWED'; end if;
  return new;
end $$;
create trigger t_blocked before insert on blood_requests for each row execute function stop_blocked();

-- Smart ranking: distance, adjusted by reply rate, reply speed and verification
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
    where d.available and d.consent_alerts and d.user_id <> r.requester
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

create function escalate() returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare r record;
begin
  for r in select id from blood_requests b where status <> 'cancelled' and needed_by > now()
    and last_batch < now() - interval '15 minutes'
    and (select count(*) from request_matches m where m.request_id = b.id and response = 'accepted') < units
    for update skip locked
  loop
    update blood_requests set last_batch = now() where id = r.id;
    perform match_donors(r.id);
  end loop;
end $$;

create function remind_donors() returns void language sql security definer set search_path = public, pg_temp as $$
  with due as (
    update donor_profiles d set reminded_for = d.last_donation from app_settings s
    where d.consent_alerts and d.last_donation <= current_date - s.donation_interval_days
      and d.reminded_for is distinct from d.last_donation
    returning d.user_id)
  insert into notifications (user_id, kind) select user_id, 'can_donate_again' from due
$$;

create function set_progress(rid uuid, step text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  update request_matches m set progress = step from blood_requests r
  where r.id = rid and m.request_id = rid and m.donor = auth.uid() and m.response = 'accepted'
    and r.status <> 'cancelled' and r.needed_by > now()
    and (m.progress is null or (m.progress = 'on_way' and step = 'arrived'));
  if not found then raise exception 'NOT_ALLOWED'; end if;
  insert into notifications (user_id, request_id, kind)
  select requester, rid, 'donor_' || step from blood_requests where id = rid;
end $$;

create function tracking() returns table (request_id uuid, hospital text, mine boolean, name text, progress text)
language sql security definer set search_path = public, pg_temp as $$
  select r.id, r.hospital, m.donor = auth.uid(), d.display_name, m.progress
  from request_matches m join blood_requests r on r.id = m.request_id join donor_profiles d on d.user_id = m.donor
  where m.response = 'accepted' and r.status <> 'cancelled' and r.needed_by > now()
    and auth.uid() in (m.donor, r.requester)
$$;

create function my_roles() returns json language sql security definer set search_path = public, pg_temp as $$
  select json_build_object('admin', exists(select 1 from admins where user_id = auth.uid()),
    'org', (select row_to_json(o) from orgs o where user_id = auth.uid()))
$$;

create function apply_org(p_name text) returns void language sql security definer set search_path = public, pg_temp as $$
  insert into orgs (user_id, name) values (auth.uid(), trim(p_name)) on conflict do nothing
$$;

create function org_post(p_abo text, p_rh text, p_component text, p_units int, p_hospital text,
  p_area text, p_district text, p_lat float8, p_lng float8, p_needed_by timestamptz)
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare rid uuid;
begin
  if not exists (select 1 from orgs where user_id = auth.uid() and approved) then raise exception 'NOT_ALLOWED'; end if;
  if not exists (select 1 from contacts where user_id = auth.uid()) then raise exception 'PHONE_NUMBER_REQUIRED'; end if;
  if p_needed_by is null or p_needed_by not between now() and now() + interval '30 days' then raise exception 'INVALID_DATE'; end if;
  perform pg_advisory_xact_lock(hashtext(auth.uid()::text));
  if (select count(*) from blood_requests where requester = auth.uid() and created_at > now() - interval '1 day') >= 20 then
    raise exception 'DAILY_LIMIT'; end if;
  insert into blood_requests (requester,abo,rh,component,units,hospital,area,district,lat,lng,needed_by)
  values (auth.uid(),p_abo,p_rh,p_component,p_units,trim(p_hospital),p_area,p_district,p_lat,p_lng,p_needed_by)
  returning id into rid;
  perform match_donors(rid);
  return rid;
end $$;

create function admin_list() returns table (kind text, id uuid, label text)
language sql security definer set search_path = public, pg_temp as $$
  select * from (
    select 'report', r.request_id, b.hospital || ': ' || r.reason from reports r join blood_requests b on b.id = r.request_id where r.open
    union all select 'donor', user_id, display_name || ' ' || abo || rh || ', ' || area from donor_profiles where not verified
    union all select 'org', user_id, name from orgs where not approved
    union all select 'blocked', b.user_id, u.email::text from blocked b join auth.users u on u.id = b.user_id
  ) x(kind, id, label) where exists (select 1 from admins where user_id = auth.uid())
$$;

create function admin_act(act text, target uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare who uuid;
begin
  if not exists (select 1 from admins where user_id = auth.uid()) then raise exception 'NOT_ALLOWED'; end if;
  if act = 'verify' then update donor_profiles set verified = true where user_id = target;
  elsif act = 'approve' then update orgs set approved = true where user_id = target;
  elsif act = 'dismiss' then update reports set open = false where request_id = target;
  elsif act = 'unblock' then delete from blocked where user_id = target;
  elsif act in ('block','block_requester') then
    who := target;
    if act = 'block_requester' then
      select requester into who from blood_requests where id = target;
      update reports set open = false where request_id = target;
    end if;
    insert into blocked values (who) on conflict do nothing;
    update donor_profiles set available = false, verified = false where user_id = who;
    update orgs set approved = false where user_id = who;
    with c as (update blood_requests set status = 'cancelled' where requester = who and status <> 'cancelled' returning id)
    insert into notifications (user_id, request_id, kind)
    select m.donor, c.id, 'request_cancelled' from c join request_matches m on m.request_id = c.id;
  end if;
end $$;

revoke execute on function on_response(), stop_blocked(), escalate(), remind_donors() from public, anon, authenticated;
revoke execute on function set_progress(uuid,text), tracking(), my_roles(), apply_org(text),
  org_post(text,text,text,int,text,text,text,float8,float8,timestamptz), admin_list(), admin_act(text,uuid) from public, anon;
grant execute on function set_progress(uuid,text), tracking(), my_roles(), apply_org(text),
  org_post(text,text,text,int,text,text,text,float8,float8,timestamptz), admin_list(), admin_act(text,uuid) to authenticated;

create extension if not exists pg_cron;
select cron.schedule('escalate', '*/5 * * * *', 'select public.escalate()');
select cron.schedule('remind', '0 4 * * *', 'select public.remind_donors()');  -- 10:00 Bangladesh

-- Make yourself admin (change the email, then run):
-- insert into admins select id from auth.users where email = 'you@example.com';
