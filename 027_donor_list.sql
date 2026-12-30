-- Run once in the Supabase SQL Editor, after 026. Safe to run again.
begin;
alter table donor_profiles add column if not exists listed boolean not null default false;
create table if not exists contact_requests (
  id bigint generated always as identity primary key,
  seeker uuid not null references auth.users on delete cascade,
  donor uuid not null references donor_profiles on delete cascade,
  note text not null check (char_length(note) between 5 and 200),
  status text not null default 'pending' check (status in ('pending','accepted','declined','cancelled')),
  created_at timestamptz not null default now(),
  answered_at timestamptz,
  unique (seeker, donor));
alter table contact_requests enable row level security; -- no policies: functions only

alter table notifications drop constraint if exists notifications_kind_check;
alter table notifications add constraint notifications_kind_check check (kind in
 ('blood_needed','donor_accepted','donor_withdrew','request_cancelled','donor_on_way','donor_arrived',
  'can_donate_again','request_updated','request_fulfilled','confirm_donation','contact_request','contact_accepted'));

create or replace function can_contact() returns boolean language sql stable security definer set search_path=public,pg_temp as $$
  select exists(select 1 from contacts where user_id=auth.uid()) and not exists(select 1 from blocked where user_id=auth.uid()) $$;

create or replace function set_listed(on_ boolean) returns void language plpgsql security definer set search_path=public,pg_temp as $$
begin
  update donor_profiles set listed = on_ where user_id=auth.uid();
  if not found then raise exception 'NO_DONOR_PROFILE'; end if;
end $$;

-- Name, group and area only. No phone, no account id, no location.
create or replace function donor_directory() returns table (id uuid, name text, grp text, area text, verified boolean)
language sql stable security definer set search_path=public,pg_temp as $$
  select d.public_id, d.display_name, d.abo||d.rh, d.area, d.verified
  from donor_profiles d, app_settings s
  where can_contact() and d.listed and d.available and d.user_id <> auth.uid()
    and not exists (select 1 from blocked b where b.user_id=d.user_id)
    and (d.resume_on is null or d.resume_on <= current_date)
    and (d.last_donation is null or d.last_donation <= current_date - s.donation_interval_days)
  order by d.area, d.display_name limit 500 $$;

create or replace function ask_donor(p_donor uuid, p_note text) returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare who uuid;
begin
  if not can_contact() then raise exception 'PHONE_NUMBER_REQUIRED'; end if;
  perform pg_advisory_xact_lock(hashtext(auth.uid()::text));
  select user_id into who from donor_profiles where public_id=p_donor and listed and available and user_id<>auth.uid();
  if who is null then raise exception 'DONOR_UNAVAILABLE'; end if;
  if (select count(*) from contact_requests where seeker=auth.uid() and created_at > now()-interval '1 day') >= 5 then
    raise exception 'DAILY_LIMIT'; end if;
  insert into contact_requests as c (seeker,donor,note) values (auth.uid(),who,trim(p_note))
  on conflict (seeker,donor) do update set note=excluded.note, status='pending', created_at=now(), answered_at=null
    where (c.status='cancelled' and c.created_at < now()-interval '1 day')
       or (c.status='declined' and c.created_at < now()-interval '7 days')
       or (c.status='accepted' and c.answered_at < now()-interval '7 days');
  if not found then raise exception 'ALREADY_ASKED'; end if;
  insert into notifications (user_id,kind) values (who,'contact_request');
end $$;

create or replace function answer_contact(p_id bigint, ok boolean) returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare who uuid;
begin
  if ok then
    update contact_requests set status='accepted', answered_at=now()
    where id=p_id and donor=auth.uid() and status='pending' returning seeker into who;
    if who is null then raise exception 'NOT_ALLOWED'; end if;
    insert into notifications (user_id,kind) values (who,'contact_accepted');
  else -- donor declines or stops sharing; seeker cancels
    update contact_requests set status=case when donor=auth.uid() then 'declined' else 'cancelled' end, answered_at=now()
    where id=p_id and auth.uid() in (donor,seeker) and status in ('pending','accepted');
  end if;
end $$;

-- The phone number leaves the database only for an accepted request, for 7 days.
create or replace function my_contacts() returns json language sql stable security definer set search_path=public,pg_temp as $$
  select json_build_object(
    'listed', (select listed from donor_profiles where user_id=auth.uid()),
    'incoming', (select coalesce(json_agg(json_build_object('id',id,'note',note,'status',status) order by created_at desc),'[]')
      from contact_requests where donor=auth.uid() and status in ('pending','accepted') and created_at > now()-interval '14 days'),
    'sent', (select coalesce(json_agg(json_build_object('id',c.id,'donor',d.public_id,'name',d.display_name,
        'grp',d.abo||d.rh,'area',d.area,
        'status', case when c.status='accepted' and c.answered_at < now()-interval '7 days' then 'expired' else c.status end,
        'phone', case when c.status='accepted' and c.answered_at > now()-interval '7 days' then '+88'||p.phone end,
        'last', case when c.status='accepted' and c.answered_at > now()-interval '7 days' then d.last_donation end
      ) order by c.created_at desc),'[]')
      from contact_requests c join donor_profiles d on d.user_id=c.donor left join contacts p on p.user_id=c.donor
      where c.seeker=auth.uid() and c.status<>'cancelled')) $$;

revoke execute on function can_contact(), set_listed(boolean), donor_directory(), ask_donor(uuid,text), answer_contact(bigint,boolean), my_contacts() from public, anon;
grant execute on function set_listed(boolean), donor_directory(), ask_donor(uuid,text), answer_contact(bigint,boolean), my_contacts() to authenticated;
commit;
