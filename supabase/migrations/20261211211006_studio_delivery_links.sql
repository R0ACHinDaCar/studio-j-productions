alter table public.projects
  add column photo_link text check (length(photo_link) <= 2000 and photo_link ~* '^https?://[^/[:space:]?#]+' and photo_link !~* '^https?://[^/?#]*@' and photo_link !~ '[[:cntrl:][:space:]]'),
  add column video_link text check (length(video_link) <= 2000 and video_link ~* '^https?://[^/[:space:]?#]+' and video_link !~* '^https?://[^/?#]*@' and video_link !~ '[[:cntrl:][:space:]]');

-- Create the one-off project, its password gate, and delivery destinations
-- together. Replaying the creation leaves any later delivery edits intact.
create function public.studio_create_media_share(
  p_project uuid,p_password text,p_invoice boolean,p_contact text,p_title text,
  p_files text,p_photos text,p_video text
) returns jsonb language plpgsql security invoker set search_path='' as $$
declare
  existed boolean;
  result jsonb;
begin
  if p_contact is null or nullif(trim(p_contact),'') is null then raise exception 'Missing client'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_project::text, 1));
  select exists(select from public.projects where id=p_project) into existed;
  result := public.studio_manage_share('set',p_project,p_password,p_invoice,p_contact,p_title,p_files);
  if not existed then
    update public.projects set photo_link=nullif(p_photos,''),video_link=nullif(p_video,'') where id=p_project;
  end if;
  return result;
end $$;
revoke all on function public.studio_create_media_share(uuid,text,boolean,text,text,text,text,text) from public,anon,authenticated;
grant execute on function public.studio_create_media_share(uuid,text,boolean,text,text,text,text,text) to service_role;

create or replace function public.studio_read_share(p_token text, p_session text)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'title', p.title, 'status', p.status, 'description', p.description, 'files', p.nas_link,
    'photos', p.photo_link, 'video', p.video_link,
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
