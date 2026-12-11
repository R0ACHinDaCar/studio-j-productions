alter table public.clients add column phone text check (length(phone) <= 40);
create policy "Studio edits client contacts" on public.clients for update to authenticated
  using ((select auth.jwt())->>'email' = 'sjake7082@gmail.com')
  with check ((select auth.jwt())->>'email' = 'sjake7082@gmail.com');
grant update (phone) on public.clients to authenticated;
create policy "Studio edits inquiry contacts" on public.leads for update to authenticated
  using ((select auth.jwt())->>'email' = 'sjake7082@gmail.com')
  with check ((select auth.jwt())->>'email' = 'sjake7082@gmail.com');
grant update (phone) on public.leads to authenticated;

alter table public.projects add column collection_url text,
  add column notice_operation_id uuid;
create table public.studio_client_events (
  id uuid primary key,
  project_id uuid not null references public.projects(id) on delete cascade,
  client_id uuid not null references public.clients(id) on delete cascade,
  kind text not null check (kind in ('project','status','files')),
  title text not null,
  project_status text not null,
  client_name text not null,
  recipient text,
  has_account boolean not null,
  collection_url text,
  state text not null check (state in ('queued','sending','failed','sent','no_email')),
  attempted_at timestamptz,
  created_at timestamptz not null default now()
);
create index studio_events_project_state on public.studio_client_events(project_id, state);
create index studio_events_client on public.studio_client_events(client_id);
alter table public.studio_client_events enable row level security;
revoke all on public.studio_client_events from public, anon, authenticated;
grant select, insert, update on public.studio_client_events to authenticated;
create policy "Studio manages client notifications" on public.studio_client_events to authenticated
  using ((select auth.jwt())->>'email' = 'sjake7082@gmail.com')
  with check ((select auth.jwt())->>'email' = 'sjake7082@gmail.com');

-- Snapshot the recipient and content in the same transaction as the project change.
create function studio_sharing.queue_client_event() returns trigger
language plpgsql security invoker set search_path = '' as $$
declare
  event_kind text;
begin
  if new.notice_operation_id is null then return new; end if;
  if tg_op = 'INSERT' then event_kind := 'project';
  elsif new.notice_operation_id is not distinct from old.notice_operation_id then return new;
  elsif tg_argv[0] = 'files' then event_kind := 'files';
  elsif new.status is distinct from old.status then event_kind := 'status';
  else return new;
  end if;
  insert into public.studio_client_events
    (id, project_id, client_id, kind, title, project_status, client_name, recipient, has_account, collection_url, state)
  select new.notice_operation_id, new.id, c.id, event_kind, new.title, new.status, c.name,
    nullif(trim(c.email), ''), c.auth_user_id is not null,
    case when event_kind = 'files' then new.collection_url end,
    case when nullif(trim(c.email), '') is null then 'no_email' else 'queued' end
  from public.clients c where c.id = new.client_id;
  return new;
end $$;
revoke all on function studio_sharing.queue_client_event() from public, anon, authenticated;
create trigger studio_project_notice after insert or update of status on public.projects
  for each row execute function studio_sharing.queue_client_event('project');
create trigger studio_file_notice after update of collection_url on public.projects
  for each row when (new.collection_url is not null) execute function studio_sharing.queue_client_event('files');

-- Serialize retries of the same request so replaying a request never restores an older link.
create function public.studio_request_files(p_project uuid, p_url text, p_event uuid)
returns void language plpgsql security invoker set search_path = '' as $$
begin
  if (select auth.jwt())->>'email' is distinct from 'sjake7082@gmail.com' then raise insufficient_privilege; end if;
  if p_url is null or length(p_url) > 1800 or p_url !~ '^https://ug[.]link/[A-Za-z0-9_-]+/filemgr/collect-invite/[?]id=[a-zA-Z0-9_-]{8,128}$'
    then raise exception 'Enter a UGREEN Collect Files invitation link'; end if;
  perform id from public.projects where id = p_project for update;
  if not found then raise exception 'Project unavailable'; end if;
  if exists (select 1 from public.studio_client_events where id = p_event and project_id = p_project and kind = 'files' and collection_url = p_url)
    then return; end if;
  update public.projects set collection_url = p_url, notice_operation_id = p_event where id = p_project;
end $$;
revoke all on function public.studio_request_files(uuid,text,uuid) from public, anon;
grant execute on function public.studio_request_files(uuid,text,uuid) to authenticated;
