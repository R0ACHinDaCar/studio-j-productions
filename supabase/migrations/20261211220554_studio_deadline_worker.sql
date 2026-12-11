-- pg_net is a managed extension. Treat its entire outbound request as visible:
-- a ticket alone may prompt the website to send an eligible owner email, but
-- cannot read project details, acknowledge delivery, or choose a recipient.
create table studio_sharing.deadline_worker (
  singleton boolean primary key default true check (singleton),
  secret_hash bytea not null check (octet_length(secret_hash) = 32)
);
alter table studio_sharing.deadline_worker enable row level security;
revoke all on studio_sharing.deadline_worker from public, anon, authenticated;

alter function public.studio_claim_deadline_reminder(text) set schema studio_sharing;
alter function public.studio_finish_deadline_reminder(text,boolean) set schema studio_sharing;
revoke all on function studio_sharing.studio_claim_deadline_reminder(text),
  studio_sharing.studio_finish_deadline_reminder(text,boolean) from public, anon, authenticated;

create function studio_sharing.process_deadline_reminder(p_ticket text, p_worker text, p_accepted boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if p_worker is null or octet_length(p_worker) <> 64 or p_ticket is null or octet_length(p_ticket) <> 64 then
    return null;
  end if;
  if not exists (select 1 from studio_sharing.deadline_worker w
    where w.secret_hash = extensions.digest(p_worker, 'sha256')) then
    return null;
  end if;
  if p_accepted is null then
    return studio_sharing.studio_claim_deadline_reminder(p_ticket);
  end if;
  return to_jsonb(studio_sharing.studio_finish_deadline_reminder(p_ticket,p_accepted));
end;
$$;

-- Resolve the private function when creating this invoker. The web role needs
-- EXECUTE on that one function, with no lookup rights in studio_sharing.
create function public.studio_process_deadline_reminder(p_ticket text, p_worker text, p_accepted boolean)
returns jsonb language sql volatile security invoker set search_path = ''
return studio_sharing.process_deadline_reminder(p_ticket, p_worker, p_accepted);
revoke all on function public.studio_process_deadline_reminder(text,text,boolean),
  studio_sharing.process_deadline_reminder(text,text,boolean) from public, anon, authenticated;
grant execute on function public.studio_process_deadline_reminder(text,text,boolean),
  studio_sharing.process_deadline_reminder(text,text,boolean) to anon;
notify pgrst, 'reload schema';
