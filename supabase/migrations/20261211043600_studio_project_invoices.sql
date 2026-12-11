alter table public.projects
  add column amount_due_cents bigint check (amount_due_cents between 0 and 99999999999),
  add column invoice_path text check (
    invoice_path ~ ('^' || id::text || '/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}[.]pdf$')
  );

create unique index projects_attached_invoice_idx
  on public.projects (invoice_path) where invoice_path is not null;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('project-invoices', 'project-invoices', false, 3145728, array['application/pdf']);

-- Projects are already restricted by RLS to the studio admin and their owning client.
create policy "View accessible project invoices" on storage.objects
  for select to authenticated using (
    bucket_id = 'project-invoices' and (
      ((select auth.jwt()) ->> 'email') = 'sjake7082@gmail.com'
      or exists (select 1 from public.projects p where p.invoice_path = storage.objects.name)
    )
  );

create policy "Studio can upload project invoices" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'project-invoices'
    and ((select auth.jwt()) ->> 'email') = 'sjake7082@gmail.com'
    and name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}[.]pdf$'
  );

create policy "Studio can delete project invoices" on storage.objects
  for delete to authenticated using (
    bucket_id = 'project-invoices' and ((select auth.jwt()) ->> 'email') = 'sjake7082@gmail.com'
    and not exists (select 1 from public.projects p where p.invoice_path = storage.objects.name)
  );

-- Both guest reads resolve the current share and its scope from the same session.
create function studio_sharing.open_project(p_token text, p_session text)
returns table (project_id uuid, include_invoice boolean)
language sql stable security invoker set search_path = '' as $$
  select l.project_id, l.include_invoice
  from studio_sharing.links l join studio_sharing.sessions s on s.token = l.token
  where l.token = p_token and s.session_hash = extensions.digest(p_session, 'sha256') and s.expires_at > now();
$$;
revoke all on function studio_sharing.open_project(text, text) from public, anon, authenticated;
grant execute on function studio_sharing.open_project(text, text) to service_role;

create or replace function public.studio_read_share(p_token text, p_session text)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'title', p.title, 'status', p.status, 'description', p.description, 'files', p.nas_link,
    'invoice', case when s.include_invoice then p.invoice_link end,
    'hasInvoiceFile', s.include_invoice and p.invoice_path is not null,
    'amountDueCents', case when s.include_invoice then p.amount_due_cents end
  )
  from studio_sharing.open_project(p_token, p_session) s join public.projects p on p.id = s.project_id;
$$;

create function public.studio_invoice_for_share(p_token text, p_session text)
returns text language sql stable security invoker set search_path = '' as $$
  select p.invoice_path
  from studio_sharing.open_project(p_token, p_session) s join public.projects p on p.id = s.project_id
  where s.include_invoice;
$$;
revoke all on function public.studio_invoice_for_share(text, text) from public, anon, authenticated;
grant execute on function public.studio_invoice_for_share(text, text) to service_role;
