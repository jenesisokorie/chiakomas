-- 0001_core_schema.sql
-- Core RBAC, Profiles, Audit Logs, and Storage Buckets

create extension if not exists "pgcrypto";

-- Role hierarchy enum
do $$ begin
  create type public.user_role as enum (
    'superadmin',
    'admin',
    'moderator',
    'reviewer',
    'auditor',
    'creator',
    'user'
  );
exception
  when duplicate_object then null;
end $$;

-- User profiles linked 1:1 with auth.users
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  username text unique,
  avatar_url text,
  bio text,
  role public.user_role not null default 'user',
  is_suspended boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_role on public.profiles(role);
create index if not exists idx_profiles_username on public.profiles(username);

-- Helper function to read current user's role without RLS recursion
create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

-- Updated_at trigger helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Auto-create profile on auth.users signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Prevent non-admins from escalating roles or unsuspending themselves
create or replace function public.guard_profile_sensitive_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  actor_role public.user_role;
begin
  -- Service role / SQL editor has auth.uid() = null
  if auth.uid() is null then
    return new;
  end if;

  actor_role := public.current_user_role();

  if new.role is distinct from old.role then
    if actor_role not in ('superadmin', 'admin') then
      raise exception 'Only superadmins or admins can change user roles';
    end if;
    if (new.role in ('superadmin', 'admin') or old.role in ('superadmin', 'admin'))
       and actor_role <> 'superadmin' then
      raise exception 'Only superadmin can assign or modify admin/superadmin roles';
    end if;
  end if;

  if new.is_suspended is distinct from old.is_suspended then
    if actor_role not in ('superadmin', 'admin', 'moderator') then
      raise exception 'Only staff can change suspension status';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_guard_profile_sensitive_fields on public.profiles;
create trigger trg_guard_profile_sensitive_fields
  before update on public.profiles
  for each row execute function public.guard_profile_sensitive_fields();

-- Immutable Audit Logs
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  target_type text not null,
  target_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_logs_created_at on public.audit_logs(created_at desc);
create index if not exists idx_audit_logs_actor_id on public.audit_logs(actor_id);

-- Row-Level Security
alter table public.profiles enable row level security;
alter table public.audit_logs enable row level security;

-- Profiles RLS
create policy "Public profiles are viewable by everyone"
  on public.profiles for select
  using (true);

create policy "Users can update their own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "Admins and superadmins can update any profile"
  on public.profiles for update
  using (public.current_user_role() in ('superadmin', 'admin'))
  with check (public.current_user_role() in ('superadmin', 'admin'));

-- Audit Logs RLS (append via authenticated staff/server; read-only for superadmin & auditor)
create policy "Superadmin and auditor can read audit logs"
  on public.audit_logs for select
  using (public.current_user_role() in ('superadmin', 'auditor'));

create policy "Staff can insert audit logs"
  on public.audit_logs for insert
  with check (
    public.current_user_role() in ('superadmin', 'admin', 'moderator', 'reviewer', 'creator')
  );

-- Storage Buckets
insert into storage.buckets (id, name, public)
values
  ('post-media', 'post-media', true),
  ('avatars', 'avatars', true),
  ('audiobook-chapters', 'audiobook-chapters', false)
on conflict (id) do nothing;

-- Storage Policies: avatars
create policy "Avatar images are publicly accessible"
  on storage.objects for select
  using (bucket_id = 'avatars');

create policy "Users can upload their own avatar"
  on storage.objects for insert
  with check (
    bucket_id = 'avatars'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Users can update their own avatar"
  on storage.objects for update
  using (
    bucket_id = 'avatars'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

-- Storage Policies: post-media
create policy "Post media is publicly accessible"
  on storage.objects for select
  using (bucket_id = 'post-media');

create policy "Creators and admins can upload post media"
  on storage.objects for insert
  with check (
    bucket_id = 'post-media'
    and public.current_user_role() in ('superadmin', 'admin', 'creator')
  );

create policy "Admins and owners can delete post media"
  on storage.objects for delete
  using (
    bucket_id = 'post-media'
    and (
      public.current_user_role() in ('superadmin', 'admin')
      or auth.uid() = owner
    )
  );
