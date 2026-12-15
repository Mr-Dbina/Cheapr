-- Cheapr Release B schema on Neon (docs/PLAN.md section 3 and "Neon instead of Supabase", 2026-12-16).
-- The browser never queries Postgres. The site connects as cheapr_site (0002_site_role.sql); the worker as the owner.

-- Invite list: in its own schema, which cheapr_site cannot read. Filled by SQL in the Neon console (P-14).
create schema if not exists private;
create table private.invites (
  email text primary key check (email = lower(email)),
  added_at timestamptz not null default now()
);

-- The only way the site sees the invite list: a yes or no for one email.
create function public.is_invited(addr text) returns boolean
  language sql stable security definer set search_path = private, pg_temp
  as $$ select exists (select 1 from private.invites where email = lower(addr)) $$;
revoke all on function public.is_invited(text) from public;

create table public.search_results (
  id uuid primary key default gen_random_uuid(),
  query_key text not null,
  query text not null,
  listings jsonb not null,
  errors jsonb not null,
  created_at timestamptz not null default now()
);
create index search_results_key_newest on public.search_results (query_key, created_at desc);

create table public.search_jobs (
  id uuid primary key default gen_random_uuid(),
  query text not null check (char_length(query) between 1 and 80),
  query_key text not null,
  status text not null default 'queued' check (status in ('queued', 'running', 'done', 'blocked', 'failed', 'expired')),
  created_by text not null, -- Neon Auth user id; the site checks the invite list before inserting
  created_at timestamptz not null default now(),
  started_at timestamptz,
  finished_at timestamptz,
  result_id uuid references public.search_results (id),
  error text
);
-- Two people searching the same thing share one job.
create unique index search_jobs_one_open on public.search_jobs (query_key) where status in ('queued', 'running');

create table public.worker_status (
  id int primary key check (id = 1),
  last_seen_at timestamptz
);
insert into public.worker_status (id, last_seen_at) values (1, null);

-- Worker only: marks the oldest queued job running and returns it.
create function public.claim_job() returns setof public.search_jobs
  language sql volatile
  as $$
    update public.search_jobs set status = 'running', started_at = now()
    where id = (select id from public.search_jobs where status = 'queued' order by created_at for update skip locked limit 1)
    returning *
  $$;
revoke all on function public.claim_job() from public;
