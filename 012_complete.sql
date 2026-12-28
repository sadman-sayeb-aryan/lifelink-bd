alter table blood_requests add column if not exists address text check (char_length(address) <= 200);
alter table donor_profiles add column if not exists last_active timestamptz default now();
alter table notifications add column if not exists silent boolean not null default false;
alter table notifications drop constraint notifications_kind_check;
alter table notifications add constraint notifications_kind_check check (kind in
 ('blood_needed','donor_accepted','donor_withdrew','request_cancelled','donor_on_way','donor_arrived','can_donate_again','request_updated','request_fulfilled'));
create table if not exists prefs (
  user_id uuid primary key references auth.users on delete cascade,
  muted text[] not null default '{}', quiet_from time, quiet_to time);
alter table prefs enable row level security;
create policy own_prefs on prefs for all using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update on prefs to authenticated;
create table if not exists request_events (
  id bigint generated always as identity primary key,
  request_id uuid not null references blood_requests on delete cascade,
  event text not null, at timestamptz not null default now());
create index if not exists request_events_idx on request_events (request_id, at);
alter table request_events enable row level security;

create or replace function set_silent() returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare p prefs; n time := (now() at time zone 'Asia/Dhaka')::time;
begin
  select * into p from prefs where user_id = new.user_id;
  new.silent := coalesce(new.kind = any(p.muted), false) or coalesce(
    case when p.quiet_from <= p.quiet_to then n >= p.quiet_from and n < p.quiet_to
         else n >= p.quiet_from or n < p.quiet_to end, false);
  return new;
end $$;
drop trigger if exists t_silent on notifications;
create trigger t_silent before insert on notifications for each row execute function set_silent();

create or replace function track_request() returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare k text;
begin
  if tg_op = 'INSERT' then insert into request_events (request_id, event) values (new.id, 'created'); return new; end if;
  if new.fulfilled_at is not null and old.fulfilled_at is null then k := 'request_fulfilled';
  elsif new.status = 'cancelled' and old.status <> 'cancelled' then
    insert into request_events (request_id, event) values (new.id, 'cancelled');
  elsif (new.units, new.priority, new.needed_by) is distinct from (old.units, old.priority, old.needed_by)
    and new.needed_by > now() and new.created_at < now() - interval '10 seconds' then k := 'request_updated';
  end if;
  if k is not null then
    insert into request_events (request_id, event) values (new.id, k);
    insert into notifications (user_id, request_id, kind)
    select m.donor, new.id, k from request_matches m where m.request_id = new.id and m.response <> 'declined'
      and not exists (select 1 from notifications x where x.user_id = m.donor and x.request_id = new.id and x.kind = k and x.read_at is null);
  end if;
  return new;
end $$;
drop trigger if exists t_track on blood_requests;
create trigger t_track after insert or update on blood_requests for each row execute function track_request();

create or replace function track_match() returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if new.response is distinct from old.response then
    insert into request_events (request_id, event) values (new.request_id,
      case when old.response = 'accepted' and new.response = 'declined' then 'withdrawn' else new.response end);
  end if;
  if new.progress is distinct from old.progress and new.progress is not null then
    insert into request_events (request_id, event) values (new.request_id, new.progress);
  end if;
  return new;
end $$;
drop trigger if exists t_match on request_matches;
create trigger t_match after update on request_matches for each row execute function track_match();
create or replace function track_donation() returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin insert into request_events (request_id, event) values (new.request_id, 'donation_confirmed'); return new; end $$;
drop trigger if exists t_don on donations;
create trigger t_don after insert on donations for each row execute function track_donation();

create or replace function request_detail(rid uuid) returns json language sql security definer set search_path = public, pg_temp as $$
  select json_build_object('mine', r.requester = auth.uid(), 'address', r.address,
    'events', case when r.requester = auth.uid() then
      (select json_agg(json_build_object('event', event, 'at', at) order by at) from request_events where request_id = rid) end,
    'accepted', case when r.requester = auth.uid() then
      (select json_agg(json_build_object('id', d.user_id, 'name', d.display_name))
       from request_matches m join donor_profiles d on d.user_id = m.donor where m.request_id = rid and m.response = 'accepted') end)
  from blood_requests r where r.id = rid and (r.requester = auth.uid()
    or exists (select 1 from request_matches where request_id = rid and donor = auth.uid()))
$$;
create or replace function set_address(rid uuid, a text) returns void language sql security definer set search_path = public, pg_temp as $$
  update blood_requests set address = trim(a) where id = rid and requester = auth.uid()
$$;
create or replace function fail_coordination(rid uuid, p_donor uuid) returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not exists (select 1 from blood_requests where id = rid and requester = auth.uid()) then raise exception 'NOT_ALLOWED'; end if;
  update request_matches set response = 'declined' where request_id = rid and donor = p_donor and response = 'accepted';
  if found then
    insert into request_events (request_id, event) values (rid, 'coordination_failed');
    update blood_requests set status = 'open' where id = rid and status = 'accepted'
      and not exists (select 1 from request_matches where request_id = rid and response = 'accepted');
  end if;
end $$;
-- Anonymous results: no names, ids or coordinates
create or replace function search_donors(p_group text, p_lat float8, p_lng float8, p_km int default 10,
  p_area text default null, p_verified boolean default false, p_recent boolean default false)
returns table (area text, km int, verified boolean, recent boolean)
language sql security definer set search_path = public, pg_temp as $$
  select * from (
    select d.area, greatest(1, ceil(111 * sqrt((d.lat - p_lat)^2 + ((d.lng - p_lng) * 0.92)^2)))::int as km,
      d.verified, coalesce(d.last_active > now() - interval '30 days', false) as recent
    from donor_profiles d, app_settings s
    where auth.uid() is not null and exists (select 1 from contacts where user_id = auth.uid())
      and d.user_id <> auth.uid() and d.available and d.consent_alerts and d.abo || d.rh = p_group
      and not exists (select 1 from blocked b where b.user_id = d.user_id)
      and (d.resume_on is null or d.resume_on <= current_date)
      and (d.last_donation is null or d.last_donation <= current_date - s.donation_interval_days)
      and (p_area is null or d.area = p_area)) x
  where x.km <= least(p_km, 50) and (not p_verified or x.verified) and (not p_recent or x.recent)
  order by x.km limit 50
$$;
create or replace function touch_active() returns void language sql security definer set search_path = public, pg_temp as $$
  update donor_profiles set last_active = now() where user_id = auth.uid()
$$;
create or replace function admin_suspicious() returns table (requester uuid, requests bigint, reports bigint)
language sql security definer set search_path = public, pg_temp as $$
  select r.requester, count(distinct r.id), count(p.id) from blood_requests r left join reports p on p.request_id = r.id
  where r.created_at > now() - interval '7 days' and exists (select 1 from admins where user_id = auth.uid())
  group by r.requester having count(distinct r.id) > 5 or count(p.id) > 0
$$;
revoke execute on function set_silent(), track_request(), track_match(), track_donation() from public, anon, authenticated;
revoke execute on function request_detail(uuid), set_address(uuid,text), fail_coordination(uuid,uuid),
  search_donors(text,float8,float8,int,text,boolean,boolean), touch_active(), admin_suspicious() from public, anon;
grant execute on function request_detail(uuid), set_address(uuid,text), fail_coordination(uuid,uuid),
  search_donors(text,float8,float8,int,text,boolean,boolean), touch_active(), admin_suspicious() to authenticated;
