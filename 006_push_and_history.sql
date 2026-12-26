create table if not exists push_subs (
  endpoint text primary key check (endpoint like 'https://%'),
  user_id uuid not null references auth.users on delete cascade,
  p256dh text not null, auth text not null, lang text not null default 'en'
);
alter table push_subs enable row level security;
create or replace function save_sub(p_endpoint text, p_key text, p_auth text, p_lang text)
returns void language sql security definer set search_path = public, pg_temp as $$
  insert into push_subs values (p_endpoint, auth.uid(), p_key, p_auth, p_lang)
  on conflict (endpoint) do update
  set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth, lang = excluded.lang
$$;
create or replace function my_history() returns table (created_at timestamptz, hospital text)
language sql security definer set search_path = public, pg_temp as $$
  select d.created_at, r.hospital from donations d join blood_requests r on r.id = d.request_id
  where d.donor = auth.uid() order by d.created_at desc
$$;
revoke execute on function save_sub(text,text,text,text), my_history() from public, anon;
grant execute on function save_sub(text,text,text,text), my_history() to authenticated;
