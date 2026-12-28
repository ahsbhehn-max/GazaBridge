alter table profiles add column if not exists cover text, add column if not exists avatar_pos text default '50% 50%',
 add column if not exists cover_pos text default '50% 50%', add column if not exists links text default '' check(length(links)<1500);
create table if not exists user_private(id uuid primary key references auth.users on delete cascade, birth date);
alter table user_private enable row level security;
create policy up_read on user_private for select using (id=auth.uid() or is_admin());
grant select on user_private to authenticated;
create or replace function new_profile() returns trigger language plpgsql security definer set search_path=public as $$
begin
 insert into profiles(id,name) values(new.id, left(coalesce(nullif(new.raw_user_meta_data->>'name',''),'مستخدم'),59));
 insert into user_private values(new.id, nullif(new.raw_user_meta_data->>'birth','')::date);
 return new;
end $$;
insert into profiles(id,name) select id,'مستخدم' from auth.users on conflict do nothing;
