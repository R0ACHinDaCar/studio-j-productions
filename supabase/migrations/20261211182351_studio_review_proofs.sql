-- Playback copies live in this private bucket. Original deliveries stay on the NAS.
insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('project-proofs','project-proofs',false,50000000,array['video/mp4']);

create table public.studio_proof_versions (
  id uuid primary key,
  project_id uuid not null references public.projects(id) on delete cascade,
  duration_ms integer not null check (duration_ms between 1 and 21600000),
  created_at timestamptz not null default now(),
  retired_at timestamptz
);
create unique index studio_proof_current on public.studio_proof_versions(project_id) where retired_at is null;
create index studio_proof_history on public.studio_proof_versions(project_id,created_at);
create table public.studio_proof_notes (
  id uuid primary key,
  proof_id uuid not null references public.studio_proof_versions(id) on delete cascade,
  at_ms integer not null check (at_ms >= 0),
  body text not null check (length(btrim(body)) between 1 and 1000 and length(body) <= 1000),
  created_at timestamptz not null default now()
);
create index studio_proof_notes_timeline on public.studio_proof_notes(proof_id,at_ms,created_at);
alter table public.studio_proof_versions enable row level security;
alter table public.studio_proof_notes enable row level security;
revoke all on public.studio_proof_versions, public.studio_proof_notes from public, anon, authenticated;
grant select,insert,update on public.studio_proof_versions to authenticated;
grant select on public.studio_proof_notes to authenticated;
grant insert(id,proof_id,at_ms,body) on public.studio_proof_notes to authenticated;
grant select on public.studio_proof_versions to service_role;
grant select, insert on public.studio_proof_notes to service_role;

create policy "Studio manages proof versions" on public.studio_proof_versions for all to authenticated
using (((select auth.jwt())->>'email') = 'sjake7082@gmail.com')
with check (((select auth.jwt())->>'email') = 'sjake7082@gmail.com');
create policy "Clients view current proofs of their projects" on public.studio_proof_versions for select to authenticated
using (retired_at is null and exists(select 1 from public.projects p where p.id=project_id));
create policy "Notes follow proof access" on public.studio_proof_notes for select to authenticated
using (exists(select 1 from public.studio_proof_versions v where v.id=proof_id));
create policy "Review active accessible proofs" on public.studio_proof_notes for insert to authenticated
with check (exists(select 1 from public.studio_proof_versions v where v.id=proof_id and v.retired_at is null and at_ms<=v.duration_ms));

create policy "View assigned proof media" on storage.objects for select to authenticated
using (bucket_id='project-proofs' and (
  ((select auth.jwt())->>'email')='sjake7082@gmail.com'
  or exists(select 1 from public.studio_proof_versions v where v.retired_at is null and
    v.project_id::text||'/'||v.id::text||'.mp4'=storage.objects.name)
));
create policy "Upload studio proofs" on storage.objects for insert to authenticated
with check (bucket_id='project-proofs' and ((select auth.jwt())->>'email')='sjake7082@gmail.com'
  and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}[.]mp4$'
  and exists(select 1 from public.projects p where p.id::text=split_part(storage.objects.name,'/',1)));
create policy "Discard unpublished studio proofs" on storage.objects for delete to authenticated
using (bucket_id='project-proofs' and ((select auth.jwt())->>'email')='sjake7082@gmail.com'
  and not exists(select 1 from public.studio_proof_versions v where v.retired_at is null
    and v.project_id::text||'/'||v.id::text||'.mp4'=storage.objects.name));

create function public.studio_publish_proof(p_project uuid,p_previous uuid,p_version uuid,p_duration integer)
returns boolean language plpgsql security invoker set search_path='' as $$
declare current_version uuid;
begin
  if ((select auth.jwt())->>'email') is distinct from 'sjake7082@gmail.com' then return false; end if;
  perform 1 from public.projects where id=p_project for update;
  if not found then return false; end if;
  select id into current_version from public.studio_proof_versions where project_id=p_project and retired_at is null;
  if current_version is not distinct from p_version then return true; end if;
  if current_version is distinct from p_previous then return false; end if;
  if p_version is not null and not exists(select 1 from storage.objects o where o.bucket_id='project-proofs'
    and o.name=p_project::text||'/'||p_version::text||'.mp4'
    and o.metadata->>'mimetype'='video/mp4' and (o.metadata->>'size')::bigint between 1 and 50000000) then return false; end if;
  update public.studio_proof_versions set retired_at=now() where id=current_version;
  if p_version is not null then
    insert into public.studio_proof_versions(id,project_id,duration_ms) values(p_version,p_project,p_duration);
  end if;
  return true;
end $$;
revoke all on function public.studio_publish_proof(uuid,uuid,uuid,integer) from public,anon,authenticated;
grant execute on function public.studio_publish_proof(uuid,uuid,uuid,integer) to authenticated;

-- The existing password session determines the project, independent of caller input.
create function public.studio_guest_proof(p_token text,p_session text,p_version uuid default null,
 p_note_id uuid default null,p_at integer default null,p_body text default null)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare project uuid; v public.studio_proof_versions%rowtype;
begin
  select s.project_id into project from studio_sharing.open_project(p_token,p_session) s;
  if project is null then return null; end if;
  select * into v from public.studio_proof_versions where project_id=project and retired_at is null;
  if p_note_id is not null then
    if v.id is null or v.id is distinct from p_version or p_at is null or p_at not between 0 and v.duration_ms
      or nullif(btrim(p_body),'') is null or length(p_body)>1000 then return jsonb_build_object('stale',true); end if;
    insert into public.studio_proof_notes(id,proof_id,at_ms,body) values(p_note_id,v.id,p_at,btrim(p_body)) on conflict(id) do nothing;
    return jsonb_build_object('saved',exists(select 1 from public.studio_proof_notes n where n.id=p_note_id and n.proof_id=v.id and n.at_ms=p_at and n.body=btrim(p_body)));
  end if;
  if v.id is null then return jsonb_build_object('proof',null); end if;
  return jsonb_build_object('proof',jsonb_build_object('version',v.id,'path',project::text||'/'||v.id::text||'.mp4',
    'durationMs',v.duration_ms,'notes',coalesce((select jsonb_agg(jsonb_build_object('id',n.id,'atMs',n.at_ms,'body',n.body)
      order by n.at_ms,n.created_at) from public.studio_proof_notes n where n.proof_id=v.id),'[]'::jsonb)));
end $$;
revoke all on function public.studio_guest_proof(text,text,uuid,uuid,integer,text) from public,anon,authenticated;
grant execute on function public.studio_guest_proof(text,text,uuid,uuid,integer,text) to service_role;
