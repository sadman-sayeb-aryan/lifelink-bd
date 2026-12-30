-- Run once in the Supabase SQL Editor, after all earlier files. Safe to run again.
-- Do not re-run older files afterwards: they would bring the old functions back.
begin;

-- 1. Reports only flag a request. An admin decides what happens.
create or replace function report_request(rid uuid, why text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if exists (select 1 from blocked where user_id = auth.uid()) then raise exception 'NOT_ALLOWED'; end if;
  if not exists (select 1 from blood_requests where id = rid and requester = auth.uid())
     and not exists (select 1 from request_matches where request_id = rid and donor = auth.uid()) then
    raise exception 'NOT_ALLOWED';
  end if;
  insert into reports (reporter, request_id, reason) values (auth.uid(), rid, trim(why));
end $$;

-- 2. Changing name or blood group removes the Verified badge.
create or replace function drop_verified() returns trigger
language plpgsql set search_path = public, pg_temp as $$
begin new.verified := false; return new; end $$;
drop trigger if exists t_unverify on donor_profiles;
create trigger t_unverify before update on donor_profiles for each row
  when ((old.display_name, old.abo, old.rh) is distinct from (new.display_name, new.abo, new.rh))
  execute function drop_verified();

-- 3. Blocked accounts cannot delete themselves (that would erase the block).
create or replace function delete_my_account() returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if exists (select 1 from blocked where user_id = auth.uid()) then raise exception 'ACCOUNT_BLOCKED'; end if;
  delete from auth.users where id = auth.uid();
end $$;

-- 4. A donation counts only after the requester AND the donor confirm it.
create table if not exists donation_claims (
  request_id uuid references blood_requests on delete cascade,
  donor uuid references donor_profiles on delete cascade,
  at timestamptz not null default now(),
  primary key (request_id, donor));
alter table donation_claims enable row level security; -- no policies: functions only

alter table notifications drop constraint if exists notifications_kind_check;
alter table notifications add constraint notifications_kind_check check (kind in
 ('blood_needed','donor_accepted','donor_withdrew','request_cancelled','donor_on_way','donor_arrived',
  'can_donate_again','request_updated','request_fulfilled','confirm_donation'));

-- Requester's side: now only asks the donor to confirm.
create or replace function confirm_donation(rid uuid, p_donor uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform 1 from blood_requests where id = rid and requester = auth.uid()
    and status <> 'cancelled' and needed_by > now() - interval '7 days' for update;
  if not found or not exists (select 1 from request_matches
      where request_id = rid and donor = p_donor and response = 'accepted') then
    raise exception 'NOT_ALLOWED';
  end if;
  if exists (select 1 from donations d, app_settings s where d.donor = p_donor
      and d.created_at > now() - make_interval(days => s.donation_interval_days)) then
    raise exception 'DONATION_ALREADY_RECORDED';
  end if;
  insert into donation_claims (request_id, donor) values (rid, p_donor) on conflict do nothing;
  if found then
    insert into notifications (user_id, request_id, kind) values (p_donor, rid, 'confirm_donation');
  end if;
end $$;

-- Donor's side: yes records the donation, no discards the claim.
create or replace function donor_confirm_donation(rid uuid, ok boolean) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare c donation_claims;
begin
  perform 1 from blood_requests where id = rid and status <> 'cancelled' for update;
  if not found then raise exception 'NOT_ALLOWED'; end if;
  delete from donation_claims where request_id = rid and donor = auth.uid()
    and at > now() - interval '7 days' returning * into c;
  if c.donor is null then raise exception 'NOT_ALLOWED'; end if;
  if not coalesce(ok, false) then return; end if;
  if not exists (select 1 from request_matches
      where request_id = rid and donor = auth.uid() and response = 'accepted') then
    raise exception 'NOT_ALLOWED';
  end if;
  perform 1 from donor_profiles where user_id = auth.uid() for update;
  if exists (select 1 from donations d, app_settings s where d.donor = auth.uid()
      and d.created_at > now() - make_interval(days => s.donation_interval_days)) then
    raise exception 'DONATION_ALREADY_RECORDED';
  end if;
  insert into donations (request_id, donor) values (rid, auth.uid());
  update donor_profiles set last_donation = greatest(last_donation, c.at::date) where user_id = auth.uid();
  update blood_requests set needed_by = least(needed_by, now())
  where id = rid and units <= (select count(*) from donations where request_id = rid);
end $$;

create or replace function pending_claims() returns table (request_id uuid, hospital text, at timestamptz)
language sql stable security definer set search_path = public, pg_temp as $$
  select c.request_id, r.hospital, c.at from donation_claims c join blood_requests r on r.id = c.request_id
  where c.donor = auth.uid() and r.status <> 'cancelled' and c.at > now() - interval '7 days'
  order by c.at
$$;

-- Same as before, plus "waiting" so the requester sees the donor has not answered yet.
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
          'donated', exists (select 1 from donations x where x.donor = d.user_id and x.request_id = rid),
          'waiting', exists (select 1 from donation_claims y where y.donor = d.user_id and y.request_id = rid
              and y.at > now() - interval '7 days'))), '[]')
       from request_matches m
       join donor_profiles d on d.user_id = m.donor
       join contacts c on c.user_id = m.donor
       where m.request_id = rid and m.response = 'accepted')
      else '[]'::json end)
  from blood_requests r where r.id = rid and r.requester = auth.uid()
$$;

revoke execute on function drop_verified() from public, anon, authenticated;
revoke execute on function report_request(uuid,text), delete_my_account(), confirm_donation(uuid,uuid),
  donor_confirm_donation(uuid,boolean), pending_claims(), request_status(uuid) from public, anon;
grant execute on function report_request(uuid,text), delete_my_account(), confirm_donation(uuid,uuid),
  donor_confirm_donation(uuid,boolean), pending_claims(), request_status(uuid) to authenticated;
commit;
