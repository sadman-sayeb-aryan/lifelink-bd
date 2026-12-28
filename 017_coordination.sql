-- Run once in the Supabase SQL editor, after 016.
alter table request_events add column if not exists n int;

-- Stop new outreach once a request is covered or closed
create or replace function stop_outreach() returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if exists (select 1 from blood_requests r where r.id = new.request_id and
      (r.status = 'cancelled' or r.fulfilled_at is not null or r.needed_by <= now()
       or (select count(*) from request_matches m where m.request_id = r.id and m.response = 'accepted') >= r.units))
  then return null; end if;
  return new;
end $$;
drop trigger if exists t_cover on request_matches;
create trigger t_cover before insert on request_matches for each row execute function stop_outreach();

create or replace function log_notified() returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  insert into request_events (request_id, event, n)
  select request_id, 'donors_notified', count(*) from added group by request_id;
  return null;
end $$;
drop trigger if exists t_notified on request_matches;
create trigger t_notified after insert on request_matches referencing new table as added
  for each statement execute function log_notified();

-- Enough confirmed donations = fulfilled
create or replace function fill_request() returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  update blood_requests set fulfilled_at = now() where id = new.request_id and fulfilled_at is null
    and (select count(*) from donations where request_id = new.request_id) >= units;
  return new;
end $$;
drop trigger if exists t_fill on donations;
create trigger t_fill after insert on donations for each row execute function fill_request();

create or replace function close_request() returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if (new.fulfilled_at is not null and old.fulfilled_at is null) or (new.status = 'cancelled' and old.status <> 'cancelled') then
    insert into request_events (request_id, event) values (new.id, 'closed');
    update notifications set read_at = now() where request_id = new.id and kind = 'blood_needed' and read_at is null;
  end if;
  return new;
end $$;
drop trigger if exists t_zclose on blood_requests;
create trigger t_zclose after update on blood_requests for each row execute function close_request();

create or replace function hospital_contacted(rid uuid) returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not exists (select 1 from blood_requests where id = rid and requester = auth.uid()
      and status <> 'cancelled' and needed_by > now()) then raise exception 'NOT_ALLOWED'; end if;
  insert into request_events (request_id, event) select rid, 'hospital_contacted'
  where not exists (select 1 from request_events where request_id = rid and event = 'hospital_contacted');
end $$;

-- First <units> accepted donors are confirmed, later ones are backups
create or replace function coordination(rid uuid) returns json language sql security definer set search_path = public, pg_temp as $$
  with r as (select * from blood_requests b where b.id = rid and (b.requester = auth.uid()
      or exists (select 1 from request_matches where request_id = rid and donor = auth.uid()))),
  a as (select m.donor, m.progress, case when row_number() over (order by
        exists (select 1 from donations x where x.request_id = rid and x.donor = m.donor) desc, m.responded_at, m.donor)
        <= r.units then 'confirmed' else 'backup' end as role
      from request_matches m, r where m.request_id = r.id and m.response = 'accepted')
  select json_build_object('mine', r.requester = auth.uid(), 'units', r.units,
    'closed', r.status = 'cancelled' or r.fulfilled_at is not null or r.needed_by <= now(),
    'expired_at', case when r.status <> 'cancelled' and r.fulfilled_at is null and r.needed_by <= now() then r.needed_by end,
    'contacted', (select count(*) from request_matches where request_id = rid),
    'waiting', (select count(*) from request_matches where request_id = rid and response = 'pending'),
    'confirmed', (select count(*) from a where role = 'confirmed'),
    'backup', (select count(*) from a where role = 'backup'),
    'my_role', (select role from a where donor = auth.uid()),
    'people', case when r.requester = auth.uid() then (select json_agg(json_build_object(
        'name', d.display_name, 'role', a.role, 'progress', a.progress) order by a.role desc)
        from a join donor_profiles d on d.user_id = a.donor) end,
    'events', (select json_agg(json_build_object('event', event, 'at', at, 'n', n) order by at, id)
        from request_events where request_id = rid))
  from r
$$;
revoke execute on function stop_outreach(), log_notified(), fill_request(), close_request() from public, anon, authenticated;
revoke execute on function hospital_contacted(uuid), coordination(uuid) from public, anon;
grant execute on function hospital_contacted(uuid), coordination(uuid) to authenticated;
