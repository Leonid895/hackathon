-- VSK Youth Portal: first Supabase schema.
-- Public website files and current EmailJS flow are intentionally not changed by this migration.

create type public.app_role as enum ('admin', 'manager', 'viewer');
create type public.request_kind as enum ('contact', 'internship');
create type public.request_status as enum ('new', 'in_progress', 'processed', 'archived');
create type public.email_notification_status as enum ('pending', 'sent', 'failed', 'not_configured');

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated, service_role;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default 'Сотрудник' check (char_length(display_name) <= 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_roles (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  role public.app_role not null default 'viewer',
  granted_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.requests (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  request_type public.request_kind not null,
  first_name text not null check (char_length(first_name) between 1 and 80),
  last_name text not null check (char_length(last_name) between 1 and 80),
  email text not null check (char_length(email) <= 254 and position('@' in email) > 1),
  phone text check (phone is null or char_length(phone) <= 40),
  topic text check (topic is null or char_length(topic) <= 160),
  position text check (position is null or char_length(position) <= 160),
  message text not null default '' check (char_length(message) <= 5000),
  consent boolean not null default false check (consent = true),
  consent_at timestamptz not null,
  status public.request_status not null default 'new',
  assigned_to uuid references public.profiles (id) on delete set null,
  source_page text check (source_page is null or char_length(source_page) <= 500),
  email_notification_status public.email_notification_status not null default 'pending',
  email_notification_sent_at timestamptz
);

create table public.request_notes (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests (id) on delete restrict,
  author_id uuid references public.profiles (id) on delete set null,
  body text not null check (char_length(btrim(body)) between 1 and 4000),
  created_at timestamptz not null default now()
);

create table public.request_activity (
  id bigint generated always as identity primary key,
  request_id uuid not null references public.requests (id) on delete restrict,
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null check (char_length(action) between 1 and 80),
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Only hashes of network identifiers are stored. Raw IP addresses are never persisted.
create table public.request_rate_limits (
  key_hash text primary key check (char_length(key_hash) = 64),
  window_started_at timestamptz not null,
  request_count integer not null check (request_count >= 0),
  updated_at timestamptz not null default now()
);

create index requests_created_at_idx on public.requests (created_at desc);
create index requests_status_created_at_idx on public.requests (status, created_at desc);
create index requests_type_created_at_idx on public.requests (request_type, created_at desc);
create index requests_assigned_to_idx on public.requests (assigned_to) where assigned_to is not null;
create index requests_email_lower_idx on public.requests (lower(email));
create index request_notes_request_created_idx on public.request_notes (request_id, created_at desc);
create index request_activity_request_created_idx on public.request_activity (request_id, created_at desc);

-- Helper functions live in a non-exposed schema. An empty search_path and qualified
-- object names protect SECURITY DEFINER functions from search_path hijacking.
create or replace function private.has_staff_role(p_roles public.app_role[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_roles as roles
    where roles.user_id = (select auth.uid())
      and roles.role = any (p_roles)
  );
$$;

create or replace function private.user_has_assignable_role(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_roles as roles
    where roles.user_id = p_user_id
      and roles.role in ('admin'::public.app_role, 'manager'::public.app_role)
  );
$$;

grant execute on function private.has_staff_role(public.app_role[]) to authenticated;
grant execute on function private.user_has_assignable_role(uuid) to authenticated;
revoke all on function private.has_staff_role(public.app_role[]) from public, anon;
revoke all on function private.user_has_assignable_role(uuid) from public, anon;

create or replace function private.set_updated_at()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create or replace function private.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_display_name text;
begin
  v_display_name := coalesce(
    nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Сотрудник'
  );

  insert into public.profiles (id, display_name)
  values (new.id, left(v_display_name, 120))
  on conflict (id) do nothing;

  -- New accounts receive the least-privileged role. An administrator may promote them.
  insert into public.user_roles (user_id, role)
  values (new.id, 'viewer'::public.app_role)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_auth_user();

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function private.set_updated_at();

create trigger user_roles_set_updated_at
  before update on public.user_roles
  for each row execute function private.set_updated_at();

create trigger requests_set_updated_at
  before update on public.requests
  for each row execute function private.set_updated_at();

create or replace function private.log_request_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.request_activity (request_id, actor_id, action, details)
    values (
      new.id,
      (select auth.uid()),
      'request_created',
      jsonb_build_object('request_type', new.request_type, 'status', new.status)
    );
    return new;
  end if;

  if old.status is distinct from new.status
     or old.assigned_to is distinct from new.assigned_to then
    insert into public.request_activity (request_id, actor_id, action, details)
    values (
      new.id,
      (select auth.uid()),
      'request_updated',
      jsonb_build_object(
        'old_status', old.status,
        'new_status', new.status,
        'old_assigned_to', old.assigned_to,
        'new_assigned_to', new.assigned_to
      )
    );
  end if;

  return new;
end;
$$;

create trigger requests_log_activity
  after insert or update of status, assigned_to on public.requests
  for each row execute function private.log_request_activity();

create or replace function private.log_note_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.request_activity (request_id, actor_id, action, details)
  values (
    new.request_id,
    new.author_id,
    'note_added',
    jsonb_build_object('note_id', new.id)
  );
  return new;
end;
$$;

create trigger request_notes_log_activity
  after insert on public.request_notes
  for each row execute function private.log_note_activity();

-- Atomic rate-limit counter called only by the server-side create-request function.
create or replace function public.consume_request_rate_limit(
  p_key_hash text,
  p_max_requests integer default 6,
  p_window_seconds integer default 900
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
  v_now timestamptz := now();
begin
  if p_key_hash is null or char_length(p_key_hash) <> 64 then
    raise exception 'Invalid rate-limit key';
  end if;

  if p_max_requests < 1 or p_max_requests > 20
     or p_window_seconds < 60 or p_window_seconds > 3600 then
    raise exception 'Invalid rate-limit configuration';
  end if;

  insert into public.request_rate_limits (key_hash, window_started_at, request_count, updated_at)
  values (p_key_hash, v_now, 1, v_now)
  on conflict (key_hash) do update
  set
    window_started_at = case
      when public.request_rate_limits.window_started_at
        + make_interval(secs => p_window_seconds) <= v_now
      then v_now
      else public.request_rate_limits.window_started_at
    end,
    request_count = case
      when public.request_rate_limits.window_started_at
        + make_interval(secs => p_window_seconds) <= v_now
      then 1
      else public.request_rate_limits.request_count + 1
    end,
    updated_at = v_now
  returning request_count into v_count;

  return v_count <= p_max_requests;
end;
$$;

revoke all on function public.consume_request_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_request_rate_limit(text, integer, integer) to service_role;

-- Role changes are mediated by an authenticated Edge Function and checked again here.
-- This prevents an administrator from accidentally removing the last administrator.
create or replace function public.set_staff_role(
  p_actor_id uuid,
  p_target_user_id uuid,
  p_role public.app_role
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_current_role public.app_role;
  v_admin_count integer;
begin
  -- Serialize role changes so two concurrent demotions cannot remove the last admin.
  perform pg_catalog.pg_advisory_xact_lock(8273641);

  if not exists (
    select 1
    from public.user_roles
    where user_id = p_actor_id
      and role = 'admin'::public.app_role
  ) then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;

  select role
  into v_current_role
  from public.user_roles
  where user_id = p_target_user_id
  for update;

  if not found then
    raise exception 'Staff account not found' using errcode = 'P0002';
  end if;

  if v_current_role = 'admin'::public.app_role and p_role <> 'admin'::public.app_role then
    select count(*) into v_admin_count
    from public.user_roles
    where role = 'admin'::public.app_role;

    if v_admin_count <= 1 then
      raise exception 'At least one administrator must remain' using errcode = '23514';
    end if;
  end if;

  update public.user_roles
  set role = p_role, granted_by = p_actor_id
  where user_id = p_target_user_id;
end;
$$;

revoke all on function public.set_staff_role(uuid, uuid, public.app_role) from public, anon, authenticated;
grant execute on function public.set_staff_role(uuid, uuid, public.app_role) to service_role;

-- Enable RLS everywhere. Anonymous visitors receive no direct table access.
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.requests enable row level security;
alter table public.request_notes enable row level security;
alter table public.request_activity enable row level security;
alter table public.request_rate_limits enable row level security;

-- Remove broad default privileges before granting the narrow set required by the app.
revoke all on public.profiles, public.user_roles, public.requests,
  public.request_notes, public.request_activity, public.request_rate_limits
from anon, authenticated;

grant select on public.profiles, public.user_roles, public.requests,
  public.request_notes, public.request_activity to authenticated;
grant update (display_name) on public.profiles to authenticated;
grant update (status, assigned_to) on public.requests to authenticated;
grant insert (request_id, author_id, body) on public.request_notes to authenticated;

grant all on public.profiles, public.user_roles, public.requests,
  public.request_notes, public.request_activity, public.request_rate_limits
to service_role;
grant usage, select on sequence public.request_activity_id_seq to service_role;

create policy "Staff can read profiles"
  on public.profiles for select to authenticated
  using (
    id = (select auth.uid())
    or (select private.has_staff_role(array['admin', 'manager', 'viewer']::public.app_role[]))
  );

create policy "Staff can update their own display name"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy "Users can read their own role and admins can read all roles"
  on public.user_roles for select to authenticated
  using (
    user_id = (select auth.uid())
    or (select private.has_staff_role(array['admin']::public.app_role[]))
  );

create policy "Staff can read requests"
  on public.requests for select to authenticated
  using ((select private.has_staff_role(array['admin', 'manager', 'viewer']::public.app_role[])));

create policy "Admins and managers can update requests"
  on public.requests for update to authenticated
  using ((select private.has_staff_role(array['admin', 'manager']::public.app_role[])))
  with check (
    (select private.has_staff_role(array['admin', 'manager']::public.app_role[]))
    and (
      assigned_to is null
      or (select private.user_has_assignable_role(assigned_to))
    )
  );

create policy "Staff can read request notes"
  on public.request_notes for select to authenticated
  using ((select private.has_staff_role(array['admin', 'manager', 'viewer']::public.app_role[])));

create policy "Admins and managers can add request notes"
  on public.request_notes for insert to authenticated
  with check (
    author_id = (select auth.uid())
    and (select private.has_staff_role(array['admin', 'manager']::public.app_role[]))
  );

create policy "Staff can read request activity"
  on public.request_activity for select to authenticated
  using ((select private.has_staff_role(array['admin', 'manager', 'viewer']::public.app_role[])));

comment on table public.requests is 'Incoming website contact and internship requests. New rows are created only by the create-request Edge Function.';
comment on table public.user_roles is 'Application roles. Role grants are changed only by trusted server-side functions.';
comment on table public.request_activity is 'Append-only audit history generated by database triggers.';
comment on table public.request_rate_limits is 'Stores hashed request-source keys for public form rate limiting; no raw IP addresses are retained.';
