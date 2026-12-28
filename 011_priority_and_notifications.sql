alter table blood_requests
  add column if not exists priority text not null default 'normal' check (priority in ('critical','urgent','normal')),
  add column if not exists patient_name text check (char_length(patient_name) <= 80),
  add column if not exists note text check (char_length(note) <= 300),
  add column if not exists fulfilled_at timestamptz,
  add column if not exists updated_at timestamptz;
alter table notifications add column if not exists read_at timestamptz;
create index if not exists notifications_user_idx on notifications (user_id, created_at desc);

-- Owner-only edits of an active request. Null keeps the current value.
create or replace function update_request(rid uuid, p_priority text default null, p_units int default null,
  p_needed_by timestamptz default null, p_patient text default null, p_note text default null,
  p_fulfilled boolean default false)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if p_needed_by is not null and p_needed_by not between now() and now() + interval '30 days' then
    raise exception 'INVALID_DATE';
  end if;
  update blood_requests set
    priority = coalesce(p_priority, priority), units = coalesce(p_units, units),
    patient_name = coalesce(nullif(trim(p_patient), ''), patient_name), note = coalesce(p_note, note),
    fulfilled_at = case when p_fulfilled then now() end,
    needed_by = case when p_fulfilled then now() else coalesce(p_needed_by, needed_by) end,
    updated_at = now()
  where id = rid and requester = auth.uid() and status <> 'cancelled' and needed_by > now();
  if not found then raise exception 'REQUEST_UNAVAILABLE'; end if;
end $$;

-- Patient name is shown only to the requester and accepted donors
create or replace function request_extras(ids uuid[]) returns json
language sql security definer set search_path = public, pg_temp as $$
  select coalesce(json_agg(json_build_object('id', r.id, 'mine', r.requester = auth.uid(),
    'priority', r.priority, 'note', r.note, 'units', r.units, 'fulfilled', r.fulfilled_at is not null,
    'active', r.status <> 'cancelled' and r.needed_by > now(), 'created', r.created_at, 'updated', r.updated_at,
    'patient', case when r.requester = auth.uid() or m.response = 'accepted' then r.patient_name end)), '[]')
  from blood_requests r
  left join request_matches m on m.request_id = r.id and m.donor = auth.uid()
  where r.id = any(ids) and (r.requester = auth.uid() or m.donor is not null)
$$;

create or replace function mark_read(p_id bigint default null) returns void
language sql security definer set search_path = public, pg_temp as $$
  update notifications set read_at = now()
  where user_id = auth.uid() and read_at is null and (p_id is null or id = p_id)
$$;

revoke execute on function update_request(uuid,text,int,timestamptz,text,text,boolean), request_extras(uuid[]), mark_read(bigint) from public, anon;
grant execute on function update_request(uuid,text,int,timestamptz,text,text,boolean), request_extras(uuid[]), mark_read(bigint) to authenticated;
