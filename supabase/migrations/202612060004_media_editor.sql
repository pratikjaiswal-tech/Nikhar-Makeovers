create function public.save_media(p_id uuid,p_data jsonb,p_version timestamptz,p_position int default null)
returns uuid language plpgsql security invoker set search_path='' as $$
declare base public.media_items; m public.media_items; ids uuid[]; next_ids uuid[]; pos int;
begin
 if not public.is_admin() then raise exception 'Administrator required' using errcode='42501';end if;
 perform pg_advisory_xact_lock(71624019);
 if p_id is not null then
 select * into strict base from public.media_items where id=p_id for update;
 if base.updated_at is distinct from p_version then raise exception 'This item changed in another session. Reload before saving.' using errcode='40001';end if;
 end if;
 m=jsonb_populate_record(base,p_data);
 if p_id is null then
 insert into public.media_items(media_type,category_id,title_en,title_hi,description_en,description_hi,caption_en,caption_hi,alt_text_en,alt_text_hi,source_type,instagram_url,storage_path,thumbnail_path,mime_type,file_size_bytes,width,height,duration_seconds,status,is_featured)
 values(m.media_type,m.category_id,m.title_en,m.title_hi,m.description_en,m.description_hi,m.caption_en,m.caption_hi,m.alt_text_en,m.alt_text_hi,m.source_type,m.instagram_url,m.storage_path,m.thumbnail_path,m.mime_type,m.file_size_bytes,m.width,m.height,m.duration_seconds,m.status,coalesce(m.is_featured,false)) returning id into p_id;
 else
 update public.media_items set category_id=m.category_id,title_en=m.title_en,title_hi=m.title_hi,description_en=m.description_en,description_hi=m.description_hi,caption_en=m.caption_en,caption_hi=m.caption_hi,
 alt_text_en=m.alt_text_en,alt_text_hi=m.alt_text_hi,source_type=m.source_type,instagram_url=m.instagram_url,storage_path=m.storage_path,thumbnail_path=m.thumbnail_path,mime_type=m.mime_type,
 file_size_bytes=m.file_size_bytes,width=m.width,height=m.height,duration_seconds=m.duration_seconds,status=m.status,is_featured=m.is_featured where id=p_id;
 end if;
 if p_position is not null then
 select array_agg(media_id order by sort_position) into ids from public.media_orderings where scope_identifier=m.media_type;
 pos=greatest(1,least(p_position,cardinality(ids)));next_ids=array_remove(ids,p_id);
 next_ids=next_ids[1:pos-1]||array[p_id]||next_ids[pos:cardinality(next_ids)];
 perform public.save_order(m.media_type,ids,next_ids);
 end if;return p_id;end $$;
revoke all on function public.save_media(uuid,jsonb,timestamptz,int) from public,anon;
grant execute on function public.save_media(uuid,jsonb,timestamptz,int) to authenticated;
