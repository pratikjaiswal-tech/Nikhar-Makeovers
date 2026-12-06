create schema if not exists studio_private;
revoke all on schema studio_private from public;
create table public.admin_profiles (
 user_id uuid primary key references auth.users on delete cascade, display_name text,
 role text not null default 'admin' check(role='admin'), active boolean not null default true,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create function public.is_admin() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.admin_profiles where user_id=auth.uid() and active and role='admin')
 and (coalesce(auth.jwt()->>'aal','aal1')='aal2' or not exists(select 1 from auth.mfa_factors where user_id=auth.uid() and status='verified'))
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;
create table public.media_categories (
 id uuid primary key default gen_random_uuid(), name_en text not null check(trim(name_en)<>''), name_hi text, slug text unique not null check(slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
 media_type text not null check(media_type in ('photo','video','both')), description_en text, description_hi text, cover_media_id uuid,
 sort_order integer not null default 1, is_active boolean not null default true, custom_order boolean not null default false, show_empty boolean not null default false,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.media_items (
 id uuid primary key default gen_random_uuid(), media_type text not null check(media_type in ('photo','video')), category_id uuid not null references public.media_categories,
 title_en text not null check(trim(title_en)<>''), title_hi text, description_en text, description_hi text, caption_en text, caption_hi text, alt_text_en text, alt_text_hi text,
 source_type text not null default 'upload' check(source_type in ('upload','instagram')), storage_path text unique, thumbnail_path text unique,
 instagram_url text check(instagram_url ~ '^https://(www\.)?instagram\.com/(p|reel|reels)/[A-Za-z0-9_-]+/?$'),
 mime_type text, file_size_bytes bigint check(file_size_bytes>=0), width int, height int, duration_seconds numeric,
 status text not null default 'draft' check(status in ('draft','published','archived')), is_featured boolean not null default false,
 created_by uuid default auth.uid() references auth.users on delete set null, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 published_at timestamptz, archived_at timestamptz,
 check((source_type='instagram' and media_type='video' and instagram_url is not null and storage_path is null) or
 (source_type='upload' and storage_path is not null and ((media_type='photo' and storage_path ~ '^photos/[a-f0-9-]{36}/[a-f0-9-]{36}\.(jpg|png|webp)$') or
 (media_type='video' and storage_path ~ '^videos/[a-f0-9-]{36}/[a-f0-9-]{36}\.(mp4|webm)$')))),
 check(thumbnail_path is null or thumbnail_path ~ '^thumbnails/[a-f0-9-]{36}/[a-f0-9-]{36}\.(webp|jpg|png)$')
);
alter table public.media_categories add foreign key(cover_media_id) references public.media_items;
create index media_category_status on public.media_items(category_id,status);
create table public.media_orderings (
 id uuid primary key default gen_random_uuid(), media_id uuid not null references public.media_items on delete cascade,
 ordering_scope text not null check(ordering_scope in ('global','featured','category')), scope_identifier text not null, sort_position integer not null check(sort_position>0),
 updated_at timestamptz not null default now(), unique(scope_identifier,media_id), unique(scope_identifier,sort_position) deferrable initially deferred
);
create table public.service_categories (
 id uuid primary key default gen_random_uuid(), name_en text not null, name_hi text, slug text unique not null, description_en text, description_hi text,
 cover_media_id uuid references public.media_items, sort_order integer not null default 1,is_active boolean not null default true
);
create table public.services (
 id uuid primary key default gen_random_uuid(), category_id uuid not null references public.service_categories, subcategory text, subcategory_hi text,
 name_en text not null check(trim(name_en)<>''), name_hi text, description_en text,description_hi text,
 pricing_type text not null default 'inquiry',price numeric, minimum_price numeric,maximum_price numeric,duration_minutes integer check(duration_minutes>0),
 sort_order integer not null default 1,is_featured boolean not null default false,is_active boolean not null default true,
 created_at timestamptz not null default now(),updated_at timestamptz not null default now()
);
create table public.bridal_packages (
 id uuid primary key default gen_random_uuid(), name_en text not null check(trim(name_en)<>''),name_hi text,description_en text,description_hi text,
 pricing_type text not null default 'inquiry',price numeric,minimum_price numeric,maximum_price numeric,
 inclusions text[] not null default '{}',inclusions_hi text[] not null default '{}',addons text[] not null default '{}',addons_hi text[] not null default '{}',
 cover_media_id uuid references public.media_items, sort_order integer not null default 1,is_featured boolean not null default false,is_active boolean not null default false,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create function studio_private.valid_price(mode text,price numeric,lo numeric,hi numeric) returns boolean immutable language sql set search_path='' as $$
 select case when mode in ('inquiry','quote') then price is null and lo is null and hi is null
 when mode in ('fixed','starting') then price is not null and price>=0 and lo is null and hi is null
 when mode='range' then price is null and lo is not null and hi is not null and lo>=0 and hi>=lo else false end
$$;
alter table public.services add check(studio_private.valid_price(pricing_type,price,minimum_price,maximum_price));
alter table public.bridal_packages add check(studio_private.valid_price(pricing_type,price,minimum_price,maximum_price));
create table public.website_settings (
 id int primary key check(id=1),business_name text not null,owner_name text not null,tagline_en text,tagline_hi text,about_en text,about_hi text,
 experience_years int check(experience_years>=0),established_year int, address_en text,address_hi text,phone text not null check(phone ~ '^\+?[0-9]{8,15}$'),
 whatsapp text not null check(whatsapp ~ '^[1-9][0-9]{7,14}$'),instagram_url text not null check(instagram_url ~ '^https://(www\.)?instagram\.com/[a-zA-Z0-9._]+/?$'),
 email text check(email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'),maps_url text check(maps_url ~ '^https://(www\.google\.com/maps([/?]|$)|maps\.app\.goo\.gl/)'),
 opens_at time,closes_at time,weekly_off text,logo_media_id uuid references public.media_items,hero_media_id uuid references public.media_items,
 owner_media_id uuid references public.media_items,studio_media_id uuid references public.media_items,featured_visible boolean not null default true,
 featured_limit int not null default 6 check(featured_limit between 0 and 100),updated_at timestamptz not null default now()
);
create table public.testimonials (
 id uuid primary key default gen_random_uuid(),name_en text not null,name_hi text,description_en text not null,description_hi text,service_received text,
 rating int check(rating between 1 and 5),review_date date,source_url text check(source_url ~ '^https://'),cover_media_id uuid references public.media_items,
 is_active boolean not null default false,sort_order int not null default 1,created_at timestamptz not null default now(),updated_at timestamptz not null default now()
);
create table public.audit_logs (
 id uuid primary key default gen_random_uuid(),admin_user_id uuid,action_type text not null,entity_type text not null,entity_id text,item_label text,created_at timestamptz not null default now()
);
create table studio_private.cleanup_queue(bucket text not null,path text not null,created_at timestamptz not null default now(), primary key(bucket,path));
create function studio_private.touch() returns trigger language plpgsql set search_path='' as $$
begin new.updated_at=clock_timestamp(); return new; end $$;
create function studio_private.audit() returns trigger language plpgsql security definer set search_path='' as $$
declare r jsonb=case when tg_op='DELETE' then to_jsonb(old) else to_jsonb(new) end; action text=lower(tg_op);
begin
 if auth.uid() is not null then
 if tg_op='UPDATE' and tg_table_name='media_items' and r->>'status' is distinct from to_jsonb(old)->>'status' then action=r->>'status'; end if;
 if tg_op='UPDATE' and tg_table_name='services' and (r->'price',r->'pricing_type',r->'minimum_price',r->'maximum_price') is distinct from (to_jsonb(old)->'price',to_jsonb(old)->'pricing_type',to_jsonb(old)->'minimum_price',to_jsonb(old)->'maximum_price') then action='price changed'; end if;
 insert into public.audit_logs(admin_user_id,action_type,entity_type,entity_id,item_label) values(auth.uid(),action,tg_table_name,r->>'id',coalesce(r->>'title_en',r->>'name_en',r->>'business_name'));
 end if; return null;
end $$;
do $$ declare t text; begin
 foreach t in array array['admin_profiles','media_categories','media_items','media_orderings','service_categories','services','bridal_packages','website_settings','testimonials','audit_logs'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public, anon, authenticated',t);
 execute format('grant select on public.%I to authenticated',t);
 execute format('create policy admin_read on public.%I for select to authenticated using ((select public.is_admin()))',t);
 if t not in ('audit_logs','admin_profiles') then
 execute format('grant select on public.%I to anon',t);
 if t<>'media_orderings' then
 execute format('grant insert,update,delete on public.%I to authenticated',t);
 execute format('create policy admin_write on public.%I for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))',t);
 execute format('create trigger write_audit after insert or update or delete on public.%I for each row execute function studio_private.audit()',t);
 end if; end if;
 if t not in ('audit_logs','service_categories') then execute format('create trigger touch before update on public.%I for each row execute function studio_private.touch()',t);end if;
 end loop;
end $$;
create policy active_categories on public.media_categories for select using(is_active);
create policy visible_items on public.media_items for select using(status='published' and exists(select 1 from public.media_categories c where c.id=category_id and c.is_active));
create policy visible_orders on public.media_orderings for select using(exists(select 1 from public.media_items m where m.id=media_id));
create policy active_categories on public.service_categories for select using(is_active);
create policy visible_services on public.services for select using(is_active and exists(select 1 from public.service_categories c where c.id=category_id and c.is_active));
create policy published_packages on public.bridal_packages for select using(is_active);
create policy genuine_testimonials on public.testimonials for select using(is_active);
create policy public_settings on public.website_settings for select using(true);
create function studio_private.lock_media() returns trigger language plpgsql set search_path='' as $$
begin perform pg_advisory_xact_lock(71624019); return null; end $$;
create trigger lock_media before insert or update or delete on public.media_items for each statement execute function studio_private.lock_media();
create trigger lock_categories before insert or update or delete on public.media_categories for each statement execute function studio_private.lock_media();
create function studio_private.check_category() returns trigger language plpgsql set search_path='' as $$
begin
 if not exists(select 1 from public.media_categories where id=new.category_id and media_type in (new.media_type,'both')) then raise exception 'Choose a category supporting this media type';end if;
 if new.status='published' then new.published_at=coalesce(new.published_at,now());else new.published_at=null;end if;
 if new.status='archived' then new.archived_at=coalesce(new.archived_at,now());else new.archived_at=null;end if; return new;
end $$;
create trigger validate_media before insert or update on public.media_items for each row execute function studio_private.check_category();
create function studio_private.check_category_type() returns trigger language plpgsql set search_path='' as $$
begin if new.media_type<>'both' and exists(select 1 from public.media_items where category_id=new.id and media_type<>new.media_type) then raise exception 'Move incompatible media before changing category type'; end if; return new; end $$;
create trigger category_type before update of media_type on public.media_categories for each row execute function studio_private.check_category_type();
create function studio_private.sync_media() returns trigger language plpgsql security definer set search_path='' as $$
declare scopes text[]; s text;
begin
 if tg_op<>'INSERT' then
 if old.storage_path is not null and (tg_op='DELETE' or old.storage_path is distinct from new.storage_path) then
 insert into studio_private.cleanup_queue(bucket,path) values(case old.media_type when 'video' then 'portfolio-videos' else 'gallery-images' end,old.storage_path) on conflict do nothing; end if;
 if old.thumbnail_path is not null and (tg_op='DELETE' or old.thumbnail_path is distinct from new.thumbnail_path) then insert into studio_private.cleanup_queue(bucket,path) values('video-thumbnails',old.thumbnail_path) on conflict do nothing; end if;
 end if;
 if tg_op='DELETE' then return null; end if;
 scopes=array[new.media_type,new.category_id::text];
 if new.is_featured then scopes=array_append(scopes,'featured');end if;
 delete from public.media_orderings where media_id=new.id and not(scope_identifier=any(scopes));
 foreach s in array scopes loop
 insert into public.media_orderings(media_id,ordering_scope,scope_identifier,sort_position)
 select new.id,case when s='featured' then 'featured' when s in ('photo','video') then 'global' else 'category' end,s,coalesce(max(sort_position),0)+1 from public.media_orderings where scope_identifier=s
 on conflict(scope_identifier,media_id) do nothing;
 end loop;return null;end $$;
create trigger sync_media after insert or update or delete on public.media_items for each row execute function studio_private.sync_media();
create function public.save_order(p_scope text,p_expected uuid[],p_ids uuid[]) returns void language plpgsql security definer set search_path='' as $$
declare current_ids uuid[];
begin
 if not public.is_admin() then raise exception 'Administrator required' using errcode='42501'; end if;
 perform pg_advisory_xact_lock(71624019);
 select coalesce(array_agg(media_id order by sort_position),'{}') into current_ids from public.media_orderings where scope_identifier=p_scope;
 if current_ids is distinct from p_expected then raise exception 'Order changed. Reload before saving.' using errcode='40001';end if;
 if p_ids is null or cardinality(current_ids)<>cardinality(p_ids) or not(current_ids <@ p_ids and p_ids <@ current_ids) then raise exception 'Incomplete or duplicate order';end if;
 update public.media_orderings o set sort_position=a.pos from unnest(p_ids) with ordinality a(id,pos) where o.scope_identifier=p_scope and o.media_id=a.id;
 if p_scope not in ('photo','video','featured') then update public.media_categories set custom_order=true where id=p_scope::uuid; end if;
 insert into public.audit_logs(admin_user_id,action_type,entity_type,entity_id) values(auth.uid(),'reordered','media_orderings',p_scope);
end $$;
revoke all on function public.save_order(text,uuid[],uuid[]) from public,anon;
grant execute on function public.save_order(text,uuid[],uuid[]) to authenticated;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
 ('gallery-images','gallery-images',false,12582912,array['image/webp','image/jpeg','image/png']),
 ('portfolio-videos','portfolio-videos',false,52428800,array['video/mp4','video/webm']),
 ('video-thumbnails','video-thumbnails',false,12582912,array['image/webp','image/jpeg','image/png']),
 ('website-assets','website-assets',false,12582912,array['image/webp','image/jpeg','image/png'])
 on conflict(id) do update set public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
create function studio_private.valid_object(b text,p text) returns boolean immutable language sql set search_path='' as $$
select case b when 'gallery-images' then p ~ '^photos/[a-f0-9-]{36}/[a-f0-9-]{36}\.(jpg|png|webp)$'
when 'portfolio-videos' then p ~ '^videos/[a-f0-9-]{36}/[a-f0-9-]{36}\.(mp4|webm)$'
when 'video-thumbnails' then p ~ '^thumbnails/[a-f0-9-]{36}/[a-f0-9-]{36}\.(jpg|png|webp)$'
when 'website-assets' then p ~ '^branding/(hero|logo)/[a-f0-9-]{36}\.(jpg|png|webp)$' else false end $$;
grant usage on schema studio_private to authenticated;
create policy studio_admin_upload on storage.objects for insert to authenticated with check((select public.is_admin()) and studio_private.valid_object(bucket_id,name));
create policy studio_admin_read on storage.objects for select to authenticated using((select public.is_admin()) and studio_private.valid_object(bucket_id,name));
-- Replacement always uses immutable new object names. Removal runs through trusted reconciliation.
revoke execute on all functions in schema studio_private from public,anon,authenticated;
grant execute on function studio_private.valid_object(text,text),studio_private.valid_price(text,numeric,numeric,numeric) to authenticated;
