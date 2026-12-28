create or replace function is_admin() returns boolean language sql stable security definer set search_path=public,pg_temp as $$select exists(select 1 from admins where user_id=auth.uid())$$;
create table ai_settings(id int primary key default 1 check(id=1),enabled bool not null default true,daily_limit int not null default 300,blocked text not null default '');
insert into ai_settings default values;
create table ai_kb(id bigint generated always as identity primary key,title text not null,body text not null,url text,published bool not null default true);
create table ai_log(id bigint generated always as identity primary key,at timestamptz default now(),ip text,status text);
create table ai_feedback(id bigint generated always as identity primary key,at timestamptz default now(),question text check(length(question)<600),answer text check(length(answer)<4000),helpful bool);
create table ai_tickets(id bigint generated always as identity primary key,at timestamptz default now(),user_id uuid default auth.uid(),category text check(length(category)<40),message text check(length(message) between 5 and 1500),status text default 'open');
do $$ declare t text; begin foreach t in array array['ai_settings','ai_kb','ai_log','ai_feedback','ai_tickets'] loop
 execute format('alter table %I enable row level security',t);
 execute format('create policy adm on %I for all using(is_admin()) with check(is_admin())',t); end loop; end $$;
create policy fb on ai_feedback for insert with check(true);
create policy tk on ai_tickets for insert to authenticated with check(user_id=auth.uid() and status='open');
insert into ai_kb(title,body,url) values
('Account and login','Sign in or create an account with email and password, or Google, on the Account page. Use the forgot password option on the Sign in tab. Open in Chrome or Safari for Google sign-in. Save your mobile number (01XXXXXXXXX) there before requesting blood or becoming a donor. You can sign out or delete your account there.','account.html'),
('Become a donor','On Donor profile enter name, blood group, area, last donation date, travel radius, availability and consent to alerts, then Save profile. Turn availability off at any time.','donor.html'),
('Request blood','On the Request blood page choose blood group, component, units, hospital (or type it and mark it on the map), area and needed-by time, then Send request. Confirm the group with the hospital. Never pay anyone for blood.','request.html'),
('Track, cancel, respond','My activity shows your requests, status, notified count and responses, with Notify more donors, Cancel request and Report a problem for open requests. Donors accept or decline there. Accepting shares name and phone with the requester.','activity.html'),
('Search donors','Find donors shows anonymous results filtered by blood group, area, distance, verified and recently active. To contact donors, send a request.','search.html'),
('Notifications','The Notifications page lists alerts and history and can mark all as read.','notifications.html'),
('Privacy','The donor profile uses area, not home address. A donor phone number is shared only when the donor accepts a request.','privacy.html'),
('Verification and support','Verified status is set only by an administrator. Contact support to ask about it: sadmansayebaryan@gmail.com. Email is not checked around the clock. Medical emergency: call 999.','contact.html');
create function ai_faq() returns table(title text,body text) language sql security definer set search_path=public,pg_temp as $$select title,body from ai_kb where published order by id$$;
