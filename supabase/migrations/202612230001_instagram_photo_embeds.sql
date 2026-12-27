-- Allow Instagram-hosted photos as well as Reels without duplicating media in Storage.
do $$
declare
  constraint_row record;
begin
  for constraint_row in
    select conname
    from pg_constraint
    where conrelid = 'public.media_items'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%source_type%'
      and pg_get_constraintdef(oid) ilike '%storage_path%'
      and pg_get_constraintdef(oid) ilike '%media_type%'
  loop
    execute format('alter table public.media_items drop constraint %I', constraint_row.conname);
  end loop;
end $$;

alter table public.media_items
  add constraint media_items_source_path_valid check (
    (
      source_type = 'instagram'
      and media_type in ('photo', 'video')
      and instagram_url is not null
      and storage_path is null
    )
    or
    (
      source_type = 'upload'
      and storage_path is not null
      and (
        (media_type = 'photo' and storage_path ~ '^photos/[a-f0-9-]{36}/[a-f0-9-]{36}\.(jpg|png|webp)$')
        or
        (media_type = 'video' and storage_path ~ '^videos/[a-f0-9-]{36}/[a-f0-9-]{36}\.(mp4|webm)$')
      )
    )
  );
