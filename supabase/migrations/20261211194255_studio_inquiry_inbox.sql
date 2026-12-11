alter table public.leads
  add column archived_at timestamptz,
  add column brief jsonb check (
    brief is null or (jsonb_typeof(brief) = 'object' and octet_length(brief::text) <= 32000)
  );

alter policy "Anyone can submit a lead" on public.leads
  with check (archived_at is null);

-- Move only requests received before the planning-estimate builder went live.
update public.leads set archived_at = now()
where created_at < timestamptz '2026-12-11 18:29:54.308+00'
  and coalesce(budget, '') not like 'Planning estimate: %'
  and archived_at is null;
