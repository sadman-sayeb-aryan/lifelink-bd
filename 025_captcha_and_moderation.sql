-- Run once in the Supabase SQL Editor.
begin;
create extension if not exists http with schema extensions;
create table if not exists captcha_config (id int primary key default 1 check (id = 1), secret text not null);
create table if not exists captcha_passes (user_id uuid primary key references auth.users on delete cascade, at timestamptz not null default now());
alter table captcha_config enable row level security;
alter table captcha_passes enable row level security;

create or replace function pass_captcha(token text) returns boolean
language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare s text; body text;
begin
  if auth.uid() is null then return false; end if;
  select secret into s from captcha_config;
  if s is null then return true; end if;
  select content into body from http_post('https://challenges.cloudflare.com/turnstile/v0/siteverify',
    'secret=' || urlencode(s) || '&response=' || urlencode(token), 'application/x-www-form-urlencoded');
  if not coalesce((body::jsonb->>'success')::boolean, false) then return false; end if;
  insert into captcha_passes values (auth.uid(), now()) on conflict (user_id) do update set at = now();
  return true;
end $$;

-- Every new request uses up one pass, so calling the API directly cannot skip the check.
create or replace function need_captcha() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null or not exists (select 1 from captcha_config) then return new; end if;
  delete from captcha_passes where user_id = auth.uid() and at > now() - interval '5 minutes';
  if not found then raise exception 'CAPTCHA_REQUIRED'; end if;
  return new;
end $$;
drop trigger if exists t_captcha on blood_requests;
create trigger t_captcha before insert on blood_requests for each row execute function need_captcha();

create or replace function admin_reports()
returns table (request_id uuid, hospital text, status text, email text, phone text, reports bigint, reasons text)
language sql stable security definer set search_path = public, pg_temp as $$
  select b.id, b.hospital::text, b.status::text, u.email::text, c.phone::text, count(*),
    string_agg('• ' || r.reason, E'\n' order by r.created_at)
  from reports r join blood_requests b on b.id = r.request_id
  join auth.users u on u.id = b.requester left join contacts c on c.user_id = b.requester
  where r.open and is_admin()
  group by b.id, u.email, c.phone order by count(*) desc, max(r.created_at) desc
$$;

create or replace function admin_block(q text) returns int
language plpgsql security definer set search_path = public, pg_temp as $$
declare who uuid; n int := 0;
begin
  if not is_admin() then raise exception 'NOT_ALLOWED'; end if;
  for who in select u.id from auth.users u left join contacts c on c.user_id = u.id
      where (lower(u.email) = lower(trim(q)) or c.phone = trim(q))
        and not exists (select 1 from admins a where a.user_id = u.id) loop
    perform admin_act('block', who); n := n + 1;
  end loop;
  return n;
end $$;

revoke execute on function need_captcha() from public, anon, authenticated;
revoke execute on function pass_captcha(text), admin_reports(), admin_block(text) from public, anon;
grant execute on function pass_captcha(text), admin_reports(), admin_block(text) to authenticated;
commit;

-- LAST, after the site key is live (turns on the check for requests):
-- insert into captcha_config (secret) values ('YOUR_TURNSTILE_SECRET_KEY')
--   on conflict (id) do update set secret = excluded.secret;
