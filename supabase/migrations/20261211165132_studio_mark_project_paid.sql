alter table public.projects
  add column invoice_paid boolean not null default false,
  add constraint projects_paid_zero_balance check (
    not invoice_paid or amount_due_cents is not distinct from 0
  );

-- A new balance reopens billing even when saved by an older project editor.
create function studio_sharing.reopen_project_invoice()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  new.invoice_paid := false;
  return new;
end;
$$;
revoke all on function studio_sharing.reopen_project_invoice() from public, anon, authenticated;

create trigger reopen_project_invoice
  before update of amount_due_cents on public.projects
  for each row
  when (old.amount_due_cents is distinct from new.amount_due_cents and new.amount_due_cents is distinct from 0)
  execute function studio_sharing.reopen_project_invoice();

create or replace function public.studio_read_share(p_token text, p_session text)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'title', p.title, 'status', p.status, 'description', p.description, 'files', p.nas_link,
    'invoice', case when s.include_invoice then p.invoice_link end,
    'hasInvoiceFile', s.include_invoice and p.invoice_path is not null,
    'amountDueCents', case when s.include_invoice then p.amount_due_cents end,
    'invoicePaid', s.include_invoice and p.invoice_paid
  )
  from studio_sharing.open_project(p_token, p_session) s join public.projects p on p.id = s.project_id;
$$;
