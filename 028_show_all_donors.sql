-- Run once in the Supabase SQL Editor, after 027. Safe to run again.
begin;
do $$ begin
  -- only the first run switches existing donors on, so later "hide me" choices are kept
  if (select column_default from information_schema.columns
      where table_schema='public' and table_name='donor_profiles' and column_name='listed') = 'false' then
    alter table donor_profiles alter column listed set default true;
    update donor_profiles set listed = true;
  end if;
end $$;

create or replace function donor_ready(u uuid) returns boolean language sql stable security definer set search_path=public,pg_temp as $$
  select exists(select 1 from donor_profiles d, app_settings s where d.user_id=u and d.available
    and (d.resume_on is null or d.resume_on <= current_date)
    and (d.last_donation is null or d.last_donation <= current_date - s.donation_interval_days)
    and exists(select 1 from contacts c where c.user_id=u)) $$;

drop function if exists donor_directory();
create function donor_directory() returns json language sql stable security definer set search_path=public,pg_temp as $$
  select coalesce(json_agg(x order by x.area, x.ready desc, x.name),'[]') from (
    select d.public_id id, d.display_name name, d.abo||d.rh grp, d.area, d.verified, donor_ready(d.user_id) ready
    from donor_profiles d
    where can_contact() and d.listed and d.user_id <> auth.uid()
      and not exists (select 1 from blocked b where b.user_id=d.user_id)) x $$;

-- Requests can only go to donors who are ready now.
create or replace function check_ready() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin
  if new.status='pending' and not donor_ready(new.donor) then raise exception 'DONOR_UNAVAILABLE'; end if;
  return new;
end $$;
drop trigger if exists t_ready on contact_requests;
create trigger t_ready before insert or update on contact_requests for each row execute function check_ready();

revoke execute on function donor_ready(uuid), check_ready(), donor_directory() from public, anon, authenticated;
grant execute on function donor_directory() to authenticated;
commit;
