-- Staff membership management. Apply after arivu-id.sql.
create function arivu_private.arivu_staff_list(page_offset integer default 0) returns table(arivu_id text,state text,created_at timestamptz) language plpgsql stable security definer set search_path='' as $$
begin
 if not arivu_private.arivu_is_staff() then raise exception 'Staff access required'; end if;
 return query select m.arivu_id,m.state,m.created_at from public.arivu_members m where not exists(select 1 from public.arivu_staff s where s.user_id=m.user_id) order by m.created_at desc,m.arivu_id limit 100 offset greatest(0,coalesce(page_offset,0));
end; $$;
create function arivu_private.arivu_staff_state(target_id text,new_state text) returns void language plpgsql security definer set search_path='' as $$
begin
 if not arivu_private.arivu_is_staff() then raise exception 'Staff access required'; end if;
 if new_state is null or new_state not in ('active','suspended') then raise exception 'Invalid state'; end if;
 update public.arivu_members m set state=new_state where m.arivu_id=target_id and ((m.state='active' and new_state='suspended') or (m.state='suspended' and new_state='active')) and not exists(select 1 from public.arivu_staff s where s.user_id=m.user_id);
 if not found then raise exception 'Membership unavailable'; end if;
end; $$;
create function public.arivu_staff_list(page_offset integer default 0) returns table(arivu_id text,state text,created_at timestamptz) language sql stable security invoker set search_path='' as $$ select * from arivu_private.arivu_staff_list(page_offset); $$;
create function public.arivu_staff_state(target_id text,new_state text) returns void language sql security invoker set search_path='' as $$ select arivu_private.arivu_staff_state(target_id,new_state); $$;
revoke all on function arivu_private.arivu_staff_list(integer),arivu_private.arivu_staff_state(text,text),public.arivu_staff_list(integer),public.arivu_staff_state(text,text) from public,anon,authenticated;
grant execute on function arivu_private.arivu_staff_list(integer),arivu_private.arivu_staff_state(text,text),public.arivu_staff_list(integer),public.arivu_staff_state(text,text) to authenticated;
