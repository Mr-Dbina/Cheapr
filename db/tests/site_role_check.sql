-- B3 (Neon): run as cheapr_site. Every check prints "ok"; any wrong grant raises "FAIL". Nothing is kept (rollback at the end).
-- psql "$SITE_DATABASE_URL" -v ON_ERROR_STOP=1 -f db/tests/site_role_check.sql
begin;
do $$
begin
  if current_user <> 'cheapr_site' then raise exception 'FAIL: run as cheapr_site, not %', current_user; end if;

  perform count(*) from public.search_results;
  perform count(*) from public.worker_status;
  perform count(*) from public.search_jobs;
  raise notice 'ok: reads search_results, worker_status, search_jobs';

  insert into public.search_jobs (query, query_key, created_by) values ('b3 test', 'b3 test', 'b3-user');
  raise notice 'ok: inserts a queued search job';

  begin
    insert into public.search_results (query_key, query, listings, errors) values ('x', 'x', '[]', '[]');
    raise exception 'FAIL: wrote search_results';
  exception when insufficient_privilege then raise notice 'ok: cannot write search_results';
  end;

  begin
    update public.search_jobs set status = 'done';
    raise exception 'FAIL: updated search_jobs';
  exception when insufficient_privilege then raise notice 'ok: cannot change a job''s status';
  end;

  begin
    insert into public.search_jobs (query, query_key, created_by, status) values ('b3 two', 'b3 two', 'b3-user', 'done');
    raise exception 'FAIL: chose a job status';
  exception when insufficient_privilege then raise notice 'ok: cannot insert a job with its own status';
  end;

  begin
    update public.worker_status set last_seen_at = now();
    raise exception 'FAIL: wrote worker_status';
  exception when insufficient_privilege then raise notice 'ok: cannot write worker_status';
  end;

  begin
    perform count(*) from private.invites;
    raise exception 'FAIL: read the invite list';
  exception when insufficient_privilege then raise notice 'ok: cannot read the invite list';
  end;

  begin
    perform public.claim_job();
    raise exception 'FAIL: claimed a job';
  exception when insufficient_privilege then raise notice 'ok: cannot claim a job';
  end;

  if public.is_invited('nobody@example.com') then raise exception 'FAIL: unknown email invited'; end if;
  raise notice 'ok: is_invited answers for one email (unknown email: false)';
end $$;
rollback;
