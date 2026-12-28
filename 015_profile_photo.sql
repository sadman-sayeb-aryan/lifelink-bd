insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('avatars','avatars',false,524288,array['image/jpeg']) on conflict do nothing;
create policy avatar_own on storage.objects for all to authenticated
 using(bucket_id='avatars' and name=auth.uid()::text) with check(bucket_id='avatars' and name=auth.uid()::text);
create policy avatar_admin on storage.objects for select to authenticated using(bucket_id='avatars' and public.is_admin());
grant execute on function public.is_admin() to authenticated;
create or replace function need_photo() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if not exists(select 1 from storage.objects where bucket_id='avatars' and name=new.user_id::text) then raise exception 'Add a profile photo first.'; end if;
 return new;
end $$;
create trigger donor_photo before insert or update of display_name on donor_profiles for each row execute function need_photo();
