-- Run once in the Supabase SQL editor, after 001-017.
alter table donor_profiles
  add column donor_no bigint generated always as identity unique,
  add column public_id uuid not null default gen_random_uuid() unique,
  add column created_at timestamptz not null default now(), -- existing donors get today
  add column state text not null default 'break' check (state in ('temp','break')),
  add column state_at timestamptz,
  add column is_public boolean not null default false,
  add column show_photo boolean not null default false,
  add column show_stats boolean not null default false,
  add column show_area boolean not null default true;
grant update (is_public,show_photo,show_stats,show_area) on donor_profiles to authenticated;

create table donation_records (
  id bigint generated always as identity primary key,
  donor uuid not null references donor_profiles on delete cascade,
  donated_on date not null check (donated_on <= current_date and donated_on > date '2000-01-01'),
  place text not null check (char_length(place) between 3 and 150),
  status text not null default 'pending' check (status in ('pending','approved','rejected','cancelled')),
  unique (donor, donated_on));
alter table donation_records enable row level security; -- no policies: functions only

create function verified_dates(u uuid) returns setof date language sql stable security definer set search_path=public,pg_temp as $$
  select created_at::date from donations where donor=u
  union select donated_on from donation_records where donor=u and status='approved' $$;

create function set_availability(s text, back date default null) returns void language plpgsql security definer set search_path=public,pg_temp as $$
begin
  if s not in ('available','temp','break') or back <= current_date then raise exception 'INVALID'; end if;
  update donor_profiles set available=(s='available'), state=case when s='available' then state else s end,
    resume_on=case when s='available' then null else back end, state_at=now() where user_id=auth.uid();
end $$;

create function submit_donation(d date, p text) returns void language plpgsql security definer set search_path=public,pg_temp as $$
begin
  perform pg_advisory_xact_lock(hashtext(auth.uid()::text));
  if (select count(*) from donation_records where donor=auth.uid() and status='pending')>=3 then raise exception 'TOO_MANY_PENDING'; end if;
  insert into donation_records(donor,donated_on,place) values(auth.uid(),d,trim(p));
end $$;

create function cancel_donation(rec bigint) returns void language sql security definer set search_path=public,pg_temp as $$
  update donation_records set status='cancelled' where id=rec and donor=auth.uid() and status='pending' $$;

create function review_donation(rec bigint, ok boolean) returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare r donation_records;
begin
  if not is_admin() then raise exception 'NOT_ALLOWED'; end if;
  update donation_records set status=case when ok then 'approved' else 'rejected' end
    where id=rec and status='pending' and donor<>auth.uid() returning * into r;
  if not found then raise exception 'NOT_ALLOWED'; end if;
  if ok then update donor_profiles set last_donation=greatest(last_donation,r.donated_on) where user_id=r.donor; end if;
  insert into audit_log(actor,action,target) values(auth.uid(),'donation_'||r.status,r.donor);
end $$;

create function pending_donations() returns table(id bigint,name text,donated_on date,place text)
language sql security definer set search_path=public,pg_temp as $$
  select r.id,d.display_name,r.donated_on,r.place from donation_records r join donor_profiles d on d.user_id=r.donor
  where r.status='pending' and is_admin() order by r.id limit 50 $$;

-- pid null = my own profile
create function donor_card(pid uuid default null) returns json language sql stable security definer set search_path=public,pg_temp as $$
  select json_build_object('mine',m,'public_id',public_id,'code','LL-'||lpad(donor_no::text,6,'0'),
    'uid',case when m or show_photo then user_id end,'name',display_name,'group',abo||rh,
    'district',case when m or show_area then district end,'area',case when m or show_area then area end,
    'since',created_at::date,'checked',verified,'available',available,'state',state,'back',resume_on,'state_at',state_at,
    'count',case when m or show_stats then (select count(*) from verified_dates(user_id)) end,
    'last',case when m or show_stats then (select max(v) from verified_dates(user_id) v) end,
    'privacy',case when m then json_build_object('is_public',is_public,'show_photo',show_photo,'show_stats',show_stats,'show_area',show_area) end,
    'records',case when m then (select coalesce(json_agg(r order by donated_on desc),'[]') from
      (select id,donated_on,place,status from donation_records where donor=user_id) r) end)
  from (select *, coalesce(user_id=auth.uid(),false) m from donor_profiles) d
  where case when pid is null then m else public_id=pid and (m or is_public) end
    and not exists(select 1 from blocked b where b.user_id=d.user_id) $$;

create function photo_is_public(n text) returns boolean language sql stable security definer set search_path=public,pg_temp as $$
  select exists(select 1 from donor_profiles where user_id::text=n and is_public and show_photo) $$;
create policy avatar_public on storage.objects for select to anon,authenticated using(bucket_id='avatars' and public.photo_is_public(name));

revoke execute on function verified_dates(uuid),set_availability(text,date),submit_donation(date,text),cancel_donation(bigint),
  review_donation(bigint,boolean),pending_donations(),donor_card(uuid) from public,anon,authenticated;
grant execute on function set_availability(text,date),submit_donation(date,text),cancel_donation(bigint),review_donation(bigint,boolean),pending_donations() to authenticated;
grant execute on function donor_card(uuid),photo_is_public(text) to anon,authenticated;
