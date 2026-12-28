create table admins(id uuid primary key references auth.users);
create table families(
 id uuid primary key default gen_random_uuid(),
 owner uuid not null unique default auth.uid() references auth.users on delete cascade,
 name text not null, story text not null,
 photo text, audio text, video text, wallet text, network text,
 campaign text check (campaign is null or campaign like 'https://%'),
 paypal text check (paypal is null or paypal like 'https://%'),
 status text not null default 'pending', pinned boolean not null default false,
 tags text not null default '', created_at timestamptz default now());
create table private_info(owner uuid primary key default auth.uid() references auth.users on delete cascade,
 whatsapp text not null, id_path text);
create table reports(id bigint generated always as identity primary key,
 family uuid references families on delete cascade, reason text not null check(length(reason)<1000));
create table settings(id int primary key default 1 check(id=1), phone text default '', wallet text default '', link text default '');
insert into settings default values;

create function is_admin() returns boolean language sql security definer set search_path=public
 as $$ select exists(select 1 from admins where id=auth.uid()) $$;

alter table admins enable row level security;
alter table families enable row level security;
alter table private_info enable row level security;
alter table reports enable row level security;
alter table settings enable row level security;

create policy f_read on families for select using (status='approved' or owner=auth.uid() or is_admin());
create policy f_add on families for insert to authenticated
 with check (owner=auth.uid() and status='pending' and not pinned and tags='');
create policy f_admin on families for update using (is_admin());
create policy f_del on families for delete using (is_admin());
create policy p_add on private_info for insert to authenticated with check (owner=auth.uid());
create policy p_read on private_info for select using (owner=auth.uid() or is_admin());
create policy r_add on reports for insert with check (true);
create policy r_read on reports for select using (is_admin());
create policy s_read on settings for select using (true);
create policy s_edit on settings for update using (is_admin());

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
 ('media','media',true,20971520,array['image/*','audio/*','video/*']),
 ('ids','ids',false,5242880,array['image/*']);
create policy up on storage.objects for insert to authenticated
 with check (bucket_id in('media','ids') and (storage.foldername(name))[1]=auth.uid()::text);
create policy id_read on storage.objects for select using (bucket_id='ids' and is_admin());
create policy adm_del on storage.objects for delete using (bucket_id in('media','ids') and is_admin());

create table chats(id uuid primary key default gen_random_uuid(), family uuid not null references families on delete cascade,
 visitor uuid not null default auth.uid(), name text not null, status text not null default 'pending', unique(family,visitor));
create table messages(id bigint generated always as identity primary key, chat uuid not null references chats on delete cascade,
 sender uuid not null default auth.uid(), body text check(length(body)<2000), file text, created_at timestamptz default now());
create table posts(id bigint generated always as identity primary key, kind text not null check(kind in('diary','talent','ask','answer','success')),
 parent bigint references posts on delete cascade, author uuid not null default auth.uid(), name text not null,
 body text not null check(length(body)<3000), approved boolean not null default false);
create function owns(f uuid) returns boolean language sql security definer set search_path=public
 as $$ select exists(select 1 from families where id=f and owner=auth.uid()) $$;
create function in_chat(c uuid) returns boolean language sql security definer set search_path=public
 as $$ select exists(select 1 from chats where id=c and status='accepted' and (visitor=auth.uid() or owns(family))) $$;
create function has_family() returns boolean language sql security definer set search_path=public
 as $$ select exists(select 1 from families where owner=auth.uid() and status='approved') $$;
alter table chats enable row level security;
alter table messages enable row level security;
alter table posts enable row level security;
create policy c_read on chats for select using (visitor=auth.uid() or owns(family));
create policy c_add on chats for insert to authenticated with check (visitor=auth.uid() and status='pending');
create policy c_upd on chats for update using (owns(family));
revoke update on chats from anon, authenticated;
grant update(status) on chats to authenticated;
create policy m_read on messages for select using (in_chat(chat));
create policy m_add on messages for insert to authenticated with check (sender=auth.uid() and in_chat(chat)
 and (file is null or file like chat::text||'/%'));
create policy o_read on posts for select using (approved or author=auth.uid() or is_admin());
create policy o_add on posts for insert to authenticated with check (author=auth.uid() and (is_admin() or
 (not approved and (kind in('talent','ask') or (kind in('diary','answer') and has_family())))));
create policy o_upd on posts for update using (is_admin());
create policy o_del on posts for delete using (is_admin());
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('chat','chat',false,5242880,array['image/*','audio/*']);
create policy chat_up on storage.objects for insert to authenticated with check (bucket_id='chat' and in_chat(((storage.foldername(name))[1])::uuid));
create policy chat_read on storage.objects for select using (bucket_id='chat' and in_chat(((storage.foldername(name))[1])::uuid));

create table profiles(id uuid primary key references auth.users on delete cascade, name text not null check(length(name)<60), bio text default '' check(length(bio)<500), avatar text);
create function new_profile() returns trigger language plpgsql security definer set search_path=public as $$
begin insert into profiles(id,name) values(new.id, left(coalesce(nullif(new.raw_user_meta_data->>'name',''),'مستخدم'),59)); return new; end $$;
create trigger on_signup after insert on auth.users for each row execute function new_profile();
create table feed(id bigint generated always as identity primary key, author uuid not null default auth.uid() references profiles on delete cascade,
 body text not null check(length(body)<3000), photo text check(photo is null or photo like author::text||'/%'), created_at timestamptz default now());
create table likes(post bigint references feed on delete cascade, author uuid default auth.uid() references profiles on delete cascade, primary key(post,author));
create table comments(id bigint generated always as identity primary key, post bigint not null references feed on delete cascade,
 author uuid not null default auth.uid() references profiles on delete cascade, body text not null check(length(body)<500));
alter table profiles enable row level security; alter table feed enable row level security;
alter table likes enable row level security; alter table comments enable row level security;
create policy pr_read on profiles for select using (true);
create policy pr_edit on profiles for update using (id=auth.uid());
create policy fd_read on feed for select using (true);
create policy fd_add on feed for insert to authenticated with check (author=auth.uid() and (has_family() or is_admin()));
create policy fd_del on feed for delete using (author=auth.uid() or is_admin());
create policy lk_read on likes for select using (true);
create policy lk_add on likes for insert to authenticated with check (author=auth.uid());
create policy lk_del on likes for delete using (author=auth.uid());
create policy cm_read on comments for select using (true);
create policy cm_add on comments for insert to authenticated with check (author=auth.uid());
create policy cm_del on comments for delete using (author=auth.uid() or is_admin());

alter table chats add column reported boolean not null default false;
create function report_chat(c uuid) returns void language sql security definer set search_path=public
 as $$ update chats set reported=true where id=c and (visitor=auth.uid() or owns(family)) $$;
create policy c_admin on chats for select using (is_admin() and reported);
create policy m_admin on messages for select using (is_admin() and exists(select 1 from chats where id=chat and reported));

alter table families add column needs text default '' check(length(needs)<300);
alter table settings add column about text default '';

grant usage on schema public to anon, authenticated;
grant select on families, settings, posts, profiles, feed, likes, comments to anon;
grant insert on reports to anon;
grant select on families, private_info, reports, settings, chats, messages, posts, profiles, feed, likes, comments to authenticated;
grant insert on families, private_info, reports, chats, messages, posts, feed, likes, comments to authenticated;
grant update on families, settings, posts, profiles to authenticated;
grant update (status) on chats to authenticated;
grant delete on families, posts, feed, likes, comments to authenticated;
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
