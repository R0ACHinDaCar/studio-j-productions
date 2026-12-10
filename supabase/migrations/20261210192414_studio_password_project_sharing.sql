create schema if not exists studio_sharing;
revoke all on schema studio_sharing from public, anon, authenticated;
grant usage on schema studio_sharing to service_role;

create table studio_sharing.links (
  project_id uuid primary key references public.projects(id) on delete cascade,
  token text not null unique,
  password_hash text not null,
  include_invoice boolean not null default false,
  attempts integer not null default 0,
  window_start timestamptz not null default now()
);
create table studio_sharing.sessions (
  session_hash bytea primary key,
  token text not null references studio_sharing.links(token) on delete cascade,
  expires_at timestamptz not null
);
create index studio_sessions_token_expiry on studio_sharing.sessions (token, expires_at);
alter table studio_sharing.links enable row level security;
alter table studio_sharing.sessions enable row level security;
revoke all on all tables in schema studio_sharing from public, anon, authenticated;
grant select, insert, update, delete on all tables in schema studio_sharing to service_role;

-- Only the authenticated studio-owner branch in the Edge Function can call this RPC.
create or replace function public.studio_manage_share(
  p_action text, p_project uuid, p_password text default null, p_invoice boolean default false,
  p_contact text default null, p_title text default null, p_files text default null
) returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  v_client uuid;
  v_link studio_sharing.links%rowtype;
begin
  if p_action not in ('inspect','set','disable') or p_project is null then
    raise exception 'Invalid project operation';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_project::text, 1));
  select client_id into v_client from public.projects where id = p_project;
  select * into v_link from studio_sharing.links where project_id = p_project;
  if p_action = 'inspect' then
    return jsonb_build_object('token', v_link.token, 'invoice', coalesce(v_link.include_invoice, false));
  elsif p_action = 'disable' then
    delete from studio_sharing.links where project_id = p_project;
    return jsonb_build_object('disabled', true);
  end if;
  if p_password is null or length(p_password) < 10 or octet_length(p_password) > 72 then raise exception 'Invalid password length'; end if;
  if p_contact is not null then
    if nullif(trim(p_contact), '') is null or length(p_contact) > 120 or nullif(trim(p_title), '') is null or length(p_title) > 160 then raise exception 'Missing project details'; end if;
    if v_client is null then
      insert into public.clients (name, email) values (trim(p_contact), '') returning id into v_client;
      insert into public.projects (id, client_id, title, nas_link) values (p_project, v_client, trim(p_title), nullif(trim(p_files),''));
    elsif v_link.token is not null then
      -- A retried creation returns the same link without creating another project.
      return jsonb_build_object('token',v_link.token,'clientId',v_client,'invoice',v_link.include_invoice);
    end if;
  end if;
  if v_client is null then raise exception 'Project unavailable'; end if;
  -- Removing the prior token also invalidates every session issued for it.
  delete from studio_sharing.links where project_id = p_project;
  insert into studio_sharing.links (project_id, token, password_hash, include_invoice)
    values (p_project, encode(extensions.gen_random_bytes(24),'hex'), extensions.crypt(p_password,extensions.gen_salt('bf',11)),coalesce(p_invoice,false))
    returning * into v_link;
  return jsonb_build_object('token',v_link.token,'clientId',v_client,'invoice',v_link.include_invoice);
end $$;

create or replace function public.studio_unlock_share(p_token text, p_password text)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  v_link studio_sharing.links%rowtype;
  v_session text;
begin
  if p_token is null or length(p_token) <> 48 or p_password is null or octet_length(p_password) > 72 then return '{"denied":true}'::jsonb; end if;
  select * into v_link from studio_sharing.links where token = p_token for update;
  if not found then return '{"denied":true}'::jsonb; end if;
  if v_link.window_start <= now() - interval '10 minutes' then
    v_link.attempts := 0;
    update studio_sharing.links set attempts = 0, window_start = now() where token = p_token;
  end if;
  if v_link.attempts >= 8 then return '{"limited":true}'::jsonb; end if;
  if extensions.crypt(p_password, v_link.password_hash) <> v_link.password_hash then
    update studio_sharing.links set attempts = attempts + 1 where token = p_token;
    return '{"denied":true}'::jsonb;
  end if;
  update studio_sharing.links set attempts = 0, window_start = now() where token = p_token;
  delete from studio_sharing.sessions where token = p_token and expires_at <= now();
  v_session := encode(extensions.gen_random_bytes(32),'hex');
  insert into studio_sharing.sessions(session_hash,token,expires_at)
    values (extensions.digest(v_session,'sha256'),p_token,now() + interval '8 hours');
  return jsonb_build_object('session',v_session);
end $$;

create or replace function public.studio_read_share(p_token text, p_session text)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object('title',p.title,'status',p.status,'description',p.description,
    'files',p.nas_link,'invoice',case when l.include_invoice then p.invoice_link else null end)
  from studio_sharing.links l join studio_sharing.sessions s on s.token = l.token
  join public.projects p on p.id = l.project_id
  where l.token = p_token and s.session_hash = extensions.digest(p_session,'sha256') and s.expires_at > now();
$$;

create or replace function public.studio_lock_share(p_token text, p_session text)
returns void language sql security invoker set search_path='' as $$
  delete from studio_sharing.sessions where token = p_token and session_hash = extensions.digest(p_session,'sha256');
$$;

revoke all on function public.studio_manage_share(text,uuid,text,boolean,text,text,text), public.studio_unlock_share(text,text), public.studio_read_share(text,text), public.studio_lock_share(text,text) from public, anon, authenticated;
grant execute on function public.studio_manage_share(text,uuid,text,boolean,text,text,text), public.studio_unlock_share(text,text), public.studio_read_share(text,text), public.studio_lock_share(text,text) to service_role;
