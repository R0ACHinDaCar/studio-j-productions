insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
  values('project-documents','project-documents',false,10000000,array['application/pdf']);

-- Every published document is a separate immutable revision. The captured client
-- id prevents reassigned projects from exposing the former client's paperwork.
create table public.studio_project_documents (
  id uuid primary key,
  project_id uuid not null references public.projects(id) on delete restrict,
  client_id uuid not null references public.clients(id) on delete restrict,
  project_title text not null,
  title text not null check (char_length(btrim(title)) between 1 and 150),
  pdf_hash text check (pdf_hash ~ '^[a-f0-9]{64}$'),
  signer_url text,
  consent_text text,
  created_at timestamptz not null default now(),
  withdrawn_at timestamptz,
  signed_at timestamptz,
  recorded_by uuid,
  recorded_email text,
  typed_name text,
  check ((pdf_hash is not null and signer_url is null and consent_text is not null)
         or (pdf_hash is null and signer_url is not null and consent_text is null)),
  check ((signed_at is null and recorded_by is null and recorded_email is null and typed_name is null)
         or (signed_at is not null and recorded_by is not null and recorded_email is not null
             and withdrawn_at is null and ((typed_name is null) = (pdf_hash is null))))
);
create index studio_documents_project_date on public.studio_project_documents(project_id,created_at desc);
create index studio_documents_client on public.studio_project_documents(client_id);
alter table public.studio_project_documents enable row level security;
revoke all on public.studio_project_documents from public, anon, authenticated;
grant select on public.studio_project_documents to authenticated;
create policy "Read studio or assigned account documents" on public.studio_project_documents for select to authenticated
using (
  (select auth.jwt())->>'email' = 'sjake7082@gmail.com' or
  (withdrawn_at is null and exists (
    select 1 from public.projects p join public.clients c on c.id=p.client_id
    where p.id=project_id and c.id=studio_project_documents.client_id and c.auth_user_id=(select auth.uid())
  ))
);

create policy "Read a project agreement PDF" on storage.objects for select to authenticated
using (bucket_id='project-documents' and (
  (select auth.jwt())->>'email'='sjake7082@gmail.com' or exists (
    select 1 from public.studio_project_documents d
    where d.pdf_hash is not null and name=d.project_id::text||'/'||d.id::text||'.pdf'
  )
));
create policy "Studio uploads new project agreements" on storage.objects for insert to authenticated
with check (bucket_id='project-documents' and (select auth.jwt())->>'email'='sjake7082@gmail.com'
  and name ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}[.]pdf$'
  and exists(select 1 from public.projects p where p.id::text=split_part(name,'/',1))
  and not exists(select 1 from public.studio_project_documents d where d.id::text||'.pdf'=split_part(name,'/',2))
);
create policy "Studio discards unattached agreement uploads" on storage.objects for delete to authenticated
using (bucket_id='project-documents' and (select auth.jwt())->>'email'='sjake7082@gmail.com'
  and not exists(select 1 from public.studio_project_documents d where name=d.project_id::text||'/'||d.id::text||'.pdf'));

create function studio_sharing.publish_document(p_id uuid,p_project uuid,p_client uuid,p_title text,p_hash text,p_url text)
returns boolean language plpgsql security definer set search_path='' as $$
declare project public.projects%rowtype;
begin
  if (auth.jwt()->>'email') is distinct from 'sjake7082@gmail.com' or auth.uid() is null
    or p_id is null or p_title is null or char_length(btrim(p_title)) not between 1 and 150
    or p_title ~ '[[:cntrl:]]' or ((p_hash is null) = (p_url is null)) then return false; end if;
  if p_hash is not null and (p_hash !~ '^[a-f0-9]{64}$' or not exists(
    select 1 from storage.objects o where o.bucket_id='project-documents'
    and o.name=p_project::text||'/'||p_id::text||'.pdf'
    and o.metadata->>'mimetype'='application/pdf' and (o.metadata->>'size')::bigint between 1 and 10000000
  )) then return false; end if;
  if p_url is not null and (char_length(p_url)>2000 or p_url ~ '[[:space:][:cntrl:]]' or position(chr(92) in p_url)>0
    or p_url !~ '^https://([a-zA-Z0-9-]+[.])+[a-zA-Z0-9-]+(:[0-9]{1,5})?([/?#][^[:space:]]*)?$') then return false; end if;

  select * into project from public.projects where id=p_project and client_id=p_client for share;
  if not found then return false; end if;
  insert into public.studio_project_documents(id,project_id,client_id,project_title,title,pdf_hash,signer_url,consent_text)
    values(p_id,project.id,project.client_id,project.title,btrim(p_title),p_hash,p_url,
    case when p_hash is not null then 'I have reviewed this PDF and agree to its terms. I consent to sign this document electronically using my typed name.' end)
    on conflict(id) do nothing;
  return exists(select 1 from public.studio_project_documents d where d.id=p_id and d.project_id=p_project
      and d.client_id=project.client_id and d.title=btrim(p_title) and d.pdf_hash is not distinct from p_hash
      and d.signer_url is not distinct from p_url and d.withdrawn_at is null);
end $$;

create function studio_sharing.sign_document(p_id uuid,p_hash text,p_name text,p_consent text)
returns boolean language plpgsql security definer set search_path='' as $$
declare
  doc public.studio_project_documents%rowtype;
  actor uuid := auth.uid();
  account_email text := nullif(auth.jwt()->>'email','');
  signature text := btrim(p_name);
begin
  if actor is null or account_email is null or account_email='sjake7082@gmail.com'
    or signature is null or char_length(signature) not between 1 and 120 or signature ~ '[[:cntrl:]]'
    or p_hash is null or p_consent is null then return false; end if;
  select d.* into doc from public.studio_project_documents d
    join public.projects p on p.id=d.project_id and p.client_id=d.client_id
    join public.clients c on c.id=p.client_id and c.auth_user_id=actor
    where d.id=p_id and d.withdrawn_at is null and d.pdf_hash=p_hash and d.consent_text=p_consent
    for update of d for share of p,c;
  if not found then return false; end if;
  if doc.signed_at is not null then
    return doc.recorded_by=actor and doc.typed_name=signature;
  end if;
  update public.studio_project_documents set signed_at=now(),recorded_by=actor,
    recorded_email=account_email,typed_name=signature where id=doc.id;
  return true;
end $$;

create function studio_sharing.manage_document(p_id uuid,p_action text)
returns boolean language plpgsql security definer set search_path='' as $$
declare doc public.studio_project_documents%rowtype;
begin
  if auth.uid() is null or (auth.jwt()->>'email') is distinct from 'sjake7082@gmail.com' then return false; end if;
  select * into doc from public.studio_project_documents where id=p_id for update;
  if not found then return false; end if;
  if p_action='withdraw' and doc.signed_at is null then
    update public.studio_project_documents set withdrawn_at=coalesce(withdrawn_at,now()) where id=doc.id;
    return true;
  end if;
  if p_action='external-complete' and doc.signer_url is not null and doc.withdrawn_at is null then
    if doc.signed_at is null then
      update public.studio_project_documents set signed_at=now(),recorded_by=auth.uid(),
        recorded_email=auth.jwt()->>'email' where id=doc.id;
    end if;
    return true;
  end if;
  return false;
end $$;

-- Resolve the three private routines here. Browser roles may call these specific
-- operations, with identity and row checks inside each. They cannot edit rows.
create function public.studio_publish_document(p_id uuid,p_project uuid,p_client uuid,p_title text,p_hash text,p_url text)
returns boolean language sql volatile security invoker set search_path=''
return studio_sharing.publish_document(p_id,p_project,p_client,p_title,p_hash,p_url);
create function public.studio_sign_document(p_id uuid,p_hash text,p_name text,p_consent text)
returns boolean language sql volatile security invoker set search_path=''
return studio_sharing.sign_document(p_id,p_hash,p_name,p_consent);
create function public.studio_manage_document(p_id uuid,p_action text)
returns boolean language sql volatile security invoker set search_path=''
return studio_sharing.manage_document(p_id,p_action);
revoke all on function public.studio_publish_document(uuid,uuid,uuid,text,text,text), public.studio_sign_document(uuid,text,text,text),
  public.studio_manage_document(uuid,text), studio_sharing.publish_document(uuid,uuid,uuid,text,text,text),
  studio_sharing.sign_document(uuid,text,text,text), studio_sharing.manage_document(uuid,text)
  from public, anon, authenticated;
grant execute on function public.studio_publish_document(uuid,uuid,uuid,text,text,text), public.studio_sign_document(uuid,text,text,text),
  public.studio_manage_document(uuid,text), studio_sharing.publish_document(uuid,uuid,uuid,text,text,text),
  studio_sharing.sign_document(uuid,text,text,text), studio_sharing.manage_document(uuid,text)
  to authenticated;
notify pgrst, 'reload schema';
