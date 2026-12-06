-- Minimal Supabase-owned objects for the isolated PostgreSQL test database.
-- Project tables, policies, triggers, and routines come from the real migrations.
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;

create schema auth;
create table auth.users (id uuid primary key, email text unique);
create table auth.mfa_factors (id uuid primary key default gen_random_uuid(), user_id uuid references auth.users, status text not null);
create function auth.jwt() returns jsonb language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb, '{}'::jsonb)
$$;
create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;
grant usage on schema auth to anon, authenticated, service_role;
grant execute on function auth.uid() to anon, authenticated, service_role;

create schema storage;
create table storage.buckets (
  id text primary key, name text unique, public boolean default false,
  file_size_limit bigint, allowed_mime_types text[]
);
create table storage.objects (
  id uuid primary key default gen_random_uuid(), bucket_id text references storage.buckets,
  name text not null, metadata jsonb not null default '{}', owner_id text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (bucket_id, name)
);
alter table storage.objects enable row level security;
create function storage.foldername(object_name text) returns text[] language sql immutable as $$
  select (string_to_array(object_name, '/'))[:cardinality(string_to_array(object_name, '/')) - 1]
$$;
create function storage.filename(object_name text) returns text language sql immutable as $$
  select (string_to_array(object_name, '/'))[cardinality(string_to_array(object_name, '/'))]
$$;
create function storage.extension(object_name text) returns text language sql immutable as $$
  select substring(storage.filename(object_name) from '\.([^.]+)$')
$$;
grant usage on schema storage to anon, authenticated, service_role;
grant select, insert, update, delete on storage.objects to anon, authenticated, service_role;
grant usage on schema public to anon, authenticated, service_role;
