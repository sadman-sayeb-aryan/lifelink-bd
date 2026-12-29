-- Run once, after 018.
-- pid null = my own profile
create or replace function donor_card(pid uuid default null) returns json language sql stable security definer set search_path=public,pg_temp as $$
  select json_build_object('mine',m,'public_id',public_id,'code','LL-'||lpad(donor_no::text,6,'0'),
    'uid',case when m or show_photo then user_id end,'name',display_name,'group',abo||rh,
    'district',case when m or show_area then district end,'area',case when m or show_area then area end,
    'since',created_at::date,'checked',verified,'available',available,'state',state,'back',resume_on,'state_at',state_at,
    'count',case when m or show_stats then (select count(*) from verified_dates(user_id)) end,
    'last',case when m or show_stats then (select max(v) from verified_dates(user_id) v) end,
    'privacy',case when m then json_build_object('is_public',is_public,'show_photo',show_photo,'show_stats',show_stats,'show_area',show_area) end,
    'records',case when m then (select coalesce(json_agg(r order by donated_on desc),'[]') from
      (select id,donated_on,place,status from donation_records where donor=user_id
       union all select null,x.created_at::date,b.hospital,'completed' from donations x join blood_requests b on b.id=x.request_id where x.donor=user_id) r) end)
  from (select *, coalesce(user_id=auth.uid(),false) m from donor_profiles) d
  where case when pid is null then m else public_id=pid and (m or is_public) end
    and not exists(select 1 from blocked b where b.user_id=d.user_id) $$;

