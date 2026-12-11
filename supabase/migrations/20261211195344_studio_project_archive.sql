-- Archive membership belongs to the Studio Desk. Client project and guest-share
-- queries continue to read projects directly.
create table public.studio_project_archive (
  project_id uuid primary key references public.projects(id) on delete cascade,
  reason text not null check (reason in ('manual','automatic'))
);
alter table public.studio_project_archive enable row level security;
revoke all on public.studio_project_archive from public, anon, authenticated;
grant select, insert, delete on public.studio_project_archive to authenticated, service_role;
create policy "Studio manages archived projects" on public.studio_project_archive
  for all to authenticated
  using ((select auth.jwt())->>'email' = 'sjake7082@gmail.com')
  with check ((select auth.jwt())->>'email' = 'sjake7082@gmail.com');

-- AFTER receives the final billing flags from the existing payment triggers.
create function studio_sharing.sync_project_archive() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if new.status in ('Delivered', 'Delivered / Paid')
     and (new.invoice_paid or new.status = 'Delivered / Paid')
     and coalesce(new.amount_due_cents, 0) = 0 then
    -- A deliberate restore stays active while the same settled delivery stands.
    if tg_op = 'UPDATE' then
      if old.status in ('Delivered', 'Delivered / Paid')
         and (old.invoice_paid or old.status = 'Delivered / Paid')
         and coalesce(old.amount_due_cents, 0) = 0 then
        return null;
      end if;
    end if;
    insert into public.studio_project_archive (project_id, reason)
      values (new.id, 'automatic') on conflict (project_id) do nothing;
  elsif tg_op = 'UPDATE' then
    delete from public.studio_project_archive
      where project_id = new.id and reason = 'automatic';
  end if;
  return null;
end $$;
revoke all on function studio_sharing.sync_project_archive() from public, anon, authenticated;
create trigger sync_project_archive after insert or update of status, invoice_paid, amount_due_cents
  on public.projects for each row execute function studio_sharing.sync_project_archive();

insert into public.studio_project_archive (project_id, reason)
select id,'automatic' from public.projects
where status in ('Delivered','Delivered / Paid')
  and (invoice_paid or status = 'Delivered / Paid')
  and coalesce(amount_due_cents,0) = 0
on conflict (project_id) do nothing;
