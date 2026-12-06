-- Recover a successful commit even when the network drops before the browser receives its reply.
alter table public.media_items add column before_media_id uuid references public.media_items;
alter table public.media_items add check(before_media_id is null or (id<>before_media_id and media_type='photo'));
create table studio_private.media_save_receipts (
 actor uuid not null, request_id uuid not null, media_id uuid not null references public.media_items on delete cascade,
 primary key(actor,request_id)
);
revoke all on studio_private.media_save_receipts from public,anon,authenticated;
create function public.save_media_once(p_request uuid,p_id uuid,p_data jsonb,p_version timestamptz,p_position int default null)
returns uuid language plpgsql security definer set search_path='' as $$
declare saved uuid;
begin
 if not public.is_admin() or p_request is null then raise exception 'Administrator and request ID required' using errcode='42501';end if;
 perform pg_advisory_xact_lock(71624019);
 select media_id into saved from studio_private.media_save_receipts where actor=auth.uid() and request_id=p_request;
 if found then return saved;end if;
 saved=public.save_media(p_id,p_data,p_version,p_position);
 if p_data ? 'before_media_id' then
   update public.media_items set before_media_id=(p_data->>'before_media_id')::uuid where id=saved;
 end if;
 insert into studio_private.media_save_receipts(actor,request_id,media_id) values(auth.uid(),p_request,saved);
 return saved;
end $$;
revoke all on function public.save_media_once(uuid,uuid,jsonb,timestamptz,int) from public,anon;
grant execute on function public.save_media_once(uuid,uuid,jsonb,timestamptz,int) to authenticated;
