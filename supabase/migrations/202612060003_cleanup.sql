-- Queue immutable, unreferenced files. Retire names before deleting bytes, preventing a racing edit from reattaching them.
alter table studio_private.cleanup_queue add column removed_at timestamptz;
create function studio_private.check_retired_paths() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if exists(select 1 from studio_private.cleanup_queue where path in (new.storage_path,new.thumbnail_path)) then raise exception 'This upload expired. Select the file and upload it again.';end if;
 return new;
end $$;
create trigger retired_paths before insert or update of storage_path,thumbnail_path on public.media_items for each row execute function studio_private.check_retired_paths();
create function public.claim_orphans() returns table(bucket text,path text) language plpgsql security definer set search_path='' as $$
begin
 perform pg_advisory_xact_lock(71624019);
 insert into studio_private.cleanup_queue(bucket,path)
 select o.bucket_id,o.name from storage.objects o where o.bucket_id in ('gallery-images','video-thumbnails','portfolio-videos')
 and o.created_at<now()-interval '48 hours' and not exists(select 1 from public.media_items m where o.name in (m.storage_path,m.thumbnail_path))
 order by o.created_at limit 500 on conflict do nothing;
 return query select q.bucket,q.path from studio_private.cleanup_queue q where removed_at is null order by q.created_at limit 100;
end $$;
create function public.finish_cleanup(p_bucket text,p_paths text[]) returns void language sql security definer set search_path='' as $$
 update studio_private.cleanup_queue set removed_at=now() where bucket=p_bucket and path=any(p_paths);
$$;
revoke all on function public.claim_orphans(),public.finish_cleanup(text,text[]) from public,anon,authenticated;
grant execute on function public.claim_orphans(),public.finish_cleanup(text,text[]) to service_role;
revoke all on function studio_private.check_retired_paths() from public,anon,authenticated;
