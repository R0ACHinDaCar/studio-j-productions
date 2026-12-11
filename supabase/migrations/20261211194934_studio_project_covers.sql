alter table public.projects add column cover_path text check (
  cover_path ~ ('^' || id::text || '/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}[.]jpg$')
);
create unique index projects_cover_path_idx on public.projects(cover_path) where cover_path is not null;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('project-covers','project-covers',false,716800,array['image/jpeg']);

create policy "Read authorized project covers" on storage.objects for select to authenticated
using (bucket_id='project-covers' and (
  (select auth.jwt())->>'email'='sjake7082@gmail.com'
  or exists(select 1 from public.projects p where p.cover_path=storage.objects.name)
));
create policy "Studio adds cover photos" on storage.objects for insert to authenticated
with check (bucket_id='project-covers' and (select auth.jwt())->>'email'='sjake7082@gmail.com'
  and name ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}[.]jpg$');
create policy "Studio removes detached cover photos" on storage.objects for delete to authenticated
using (bucket_id='project-covers' and (select auth.jwt())->>'email'='sjake7082@gmail.com'
  and not exists(select 1 from public.projects p where p.cover_path=storage.objects.name));

create function public.studio_cover_for_share(p_token text,p_session text)
returns text language sql stable security invoker set search_path='' as $$
  select p.cover_path from studio_sharing.open_project(p_token,p_session) s
  join public.projects p on p.id=s.project_id;
$$;
revoke all on function public.studio_cover_for_share(text,text) from public,anon,authenticated;
grant execute on function public.studio_cover_for_share(text,text) to service_role;

create or replace function public.studio_read_share(p_token text, p_session text)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'title', p.title, 'status', p.status, 'description', p.description, 'files', p.nas_link,
    'completionDate', p.completion_date,
    'hasCover', p.cover_path is not null,
    'legacyCover', case when p.cover_path is null then p.thumbnail_url end,
    'invoice', case when s.include_invoice then p.invoice_link end,
    'hasInvoiceFile', s.include_invoice and p.invoice_path is not null,
    'amountDueCents', case when s.include_invoice then p.amount_due_cents end,
    'invoicePaid', s.include_invoice and p.invoice_paid,
    'paidOn', case when s.include_invoice then p.paid_on end
  )
  from studio_sharing.open_project(p_token, p_session) s join public.projects p on p.id = s.project_id;
$$;
