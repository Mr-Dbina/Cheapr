-- Grants for cheapr_site, the role the Vercel site connects as. Run after the role exists
-- (created with `neon roles create --name cheapr_site --access read_only`, which grants select on public tables, now and later).
-- On top of that: start a search job, and ask whether one email is invited. Nothing else is written by the site.
grant insert (query, query_key, created_by) on public.search_jobs to cheapr_site;
grant execute on function public.is_invited(text) to cheapr_site;
-- Defence in depth: the read-only grant must never reach the invite list or the worker's claim.
revoke all on schema private from cheapr_site;
revoke all on function public.claim_job() from cheapr_site;
