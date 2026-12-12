-- Run once in a fresh Supabase project as postgres. Do not expose privileged keys.
begin;
create schema arivu_private;
revoke all on schema arivu_private from public,anon,authenticated;
grant usage on schema arivu_private to authenticated;
create table public.arivu_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  arivu_id text not null unique default ('arv-' || left(replace(gen_random_uuid()::text,'-',''),20)),
  state text not null default 'pending' check(state in ('pending','active','suspended')),
  created_at timestamptz not null default now()
);
create table public.arivu_staff (user_id uuid primary key references auth.users(id) on delete cascade);
create table public.arivu_pairings (
  user_id uuid primary key references public.arivu_members(user_id) on delete cascade,
  code uuid not null unique,
  expires_at timestamptz not null
);
create table public.arivu_progress (
  user_id uuid primary key references public.arivu_members(user_id) on delete cascade default auth.uid(),
  notes text not null default '' check(char_length(notes)<=12000),
  updated_at timestamptz not null default now()
);
alter table public.arivu_members enable row level security;
alter table public.arivu_staff enable row level security;
alter table public.arivu_pairings enable row level security;
alter table public.arivu_progress enable row level security;
revoke all on public.arivu_members,public.arivu_staff,public.arivu_pairings,public.arivu_progress from public,anon,authenticated;
grant select on public.arivu_members to authenticated;
grant select,insert,update,delete on public.arivu_progress to authenticated;
create policy own_member on public.arivu_members for select to authenticated using (user_id=(select auth.uid()));
create policy own_progress on public.arivu_progress for all to authenticated
using (user_id=(select auth.uid()) and exists(select 1 from public.arivu_members m where m.user_id=(select auth.uid()) and m.state='active'))
with check (user_id=(select auth.uid()) and exists(select 1 from public.arivu_members m where m.user_id=(select auth.uid()) and m.state='active'));
create function arivu_private.arivu_join() returns void language plpgsql security definer set search_path='' as $$
begin
  if auth.uid() is null or not exists(select 1 from auth.users where id=auth.uid() and email_confirmed_at is not null and not is_anonymous) then raise exception 'Verified email required'; end if;
  insert into public.arivu_members(user_id) values(auth.uid()) on conflict(user_id) do nothing;
end; $$;
create function arivu_private.arivu_is_staff() returns boolean language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.arivu_staff where user_id=auth.uid());
$$;
create function arivu_private.arivu_pair() returns uuid language plpgsql security definer set search_path='' as $$
declare c uuid := gen_random_uuid();
begin
  if not exists(select 1 from public.arivu_members where user_id=auth.uid() and state in ('pending','active')) then raise exception 'Membership unavailable'; end if;
  insert into public.arivu_pairings(user_id,code,expires_at) values(auth.uid(),c,now()+interval '10 minutes')
  on conflict(user_id) do update set code=excluded.code,expires_at=excluded.expires_at;
  return c;
end; $$;
create function arivu_private.arivu_redeem(pair_code uuid) returns text language plpgsql security definer set search_path='' as $$
declare u uuid; result_id text;
begin
  if not arivu_private.arivu_is_staff() then raise exception 'Staff access required'; end if;
  delete from public.arivu_pairings where code=pair_code and expires_at>now() returning user_id into u;
  if u is null then raise exception 'Code expired or invalid'; end if;
  update public.arivu_members set state='active' where user_id=u and state in ('pending','active') returning arivu_id into result_id;
  if result_id is null then raise exception 'Membership unavailable'; end if;
  return result_id;
end; $$;
revoke all on function arivu_private.arivu_join(),arivu_private.arivu_is_staff(),arivu_private.arivu_pair(),arivu_private.arivu_redeem(uuid) from public,anon,authenticated;
grant execute on function arivu_private.arivu_join(),arivu_private.arivu_is_staff(),arivu_private.arivu_pair(),arivu_private.arivu_redeem(uuid) to authenticated;
create function public.arivu_join() returns void language sql security invoker set search_path='' as $$ select arivu_private.arivu_join(); $$;
create function public.arivu_is_staff() returns boolean language sql stable security invoker set search_path='' as $$ select arivu_private.arivu_is_staff(); $$;
create function public.arivu_pair() returns uuid language sql security invoker set search_path='' as $$ select arivu_private.arivu_pair(); $$;
create function public.arivu_redeem(pair_code uuid) returns text language sql security invoker set search_path='' as $$ select arivu_private.arivu_redeem(pair_code); $$;
revoke all on function public.arivu_join(),public.arivu_is_staff(),public.arivu_pair(),public.arivu_redeem(uuid) from public,anon,authenticated;
grant execute on function public.arivu_join(),public.arivu_is_staff(),public.arivu_pair(),public.arivu_redeem(uuid) to authenticated;
-- Private file storage; each user has access to only their own UUID folder.
insert into storage.buckets(id,name,public,file_size_limit) values('arivu-work','arivu-work',false,26214400);
create policy arivu_work_read on storage.objects for select to authenticated using (
 bucket_id='arivu-work' and (storage.foldername(name))[1]=(select auth.uid())::text and
 exists(select 1 from public.arivu_members m where m.user_id=(select auth.uid()) and m.state='active'));
create policy arivu_work_insert on storage.objects for insert to authenticated with check (
 bucket_id='arivu-work' and (storage.foldername(name))[1]=(select auth.uid())::text and
 exists(select 1 from public.arivu_members m where m.user_id=(select auth.uid()) and m.state='active'));
create policy arivu_work_delete on storage.objects for delete to authenticated using (
 bucket_id='arivu-work' and (storage.foldername(name))[1]=(select auth.uid())::text and
 exists(select 1 from public.arivu_members m where m.user_id=(select auth.uid()) and m.state='active'));
commit;
