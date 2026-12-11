alter table public.projects
  add column completion_date date,
  add column paid_on date,
  add constraint projects_date_requires_payment check (paid_on is null or invoice_paid);

-- Run after reopen_project_invoice, which can reopen billing on a balance edit.
create function studio_sharing.stamp_project_payment_date()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  if not new.invoice_paid then
    new.paid_on := null;
  elsif tg_op = 'INSERT' or not old.invoice_paid then
    new.paid_on := coalesce(new.paid_on, (now() at time zone 'America/New_York')::date);
  end if;
  return new;
end;
$$;
revoke all on function studio_sharing.stamp_project_payment_date() from public, anon, authenticated;
create trigger stamp_project_payment_date
  before insert or update of invoice_paid, paid_on, amount_due_cents on public.projects
  for each row execute function studio_sharing.stamp_project_payment_date();

create or replace function public.studio_read_share(p_token text, p_session text)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'title', p.title, 'status', p.status, 'description', p.description, 'files', p.nas_link,
    'completionDate', p.completion_date,
    'invoice', case when s.include_invoice then p.invoice_link end,
    'hasInvoiceFile', s.include_invoice and p.invoice_path is not null,
    'amountDueCents', case when s.include_invoice then p.amount_due_cents end,
    'invoicePaid', s.include_invoice and p.invoice_paid,
    'paidOn', case when s.include_invoice then p.paid_on end
  )
  from studio_sharing.open_project(p_token, p_session) s join public.projects p on p.id = s.project_id;
$$;
