create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;
grant usage on schema cron to postgres;
grant all privileges on all tables in schema cron to postgres;

-- The outbound request queue briefly contains single-use authorization headers.
revoke all on net.http_request_queue from public, anon, authenticated;

create table studio_sharing.deadline_reminders (
  project_id uuid not null references public.projects(id) on delete cascade,
  due_date date not null,
  title text,
  ticket_hash bytea unique,
  issued_at timestamptz,
  claimed_at timestamptz,
  first_send_at timestamptz,
  sent_at timestamptz,
  primary key (project_id, due_date)
);
alter table studio_sharing.deadline_reminders enable row level security;
revoke all on studio_sharing.deadline_reminders from public, anon, authenticated;

create index projects_upcoming_deadlines on public.projects (completion_date)
  where completion_date is not null and status not in ('Delivered', 'Delivered / Paid');

create function studio_sharing.upcoming_projects(at_time timestamptz)
returns table (project_id uuid, due_date date, title text)
language sql stable security invoker set search_path = '' as $$
  select p.id, p.completion_date, p.title
  from public.projects p
  where p.completion_date between (at_time at time zone 'America/New_York')::date
        and (at_time at time zone 'America/New_York')::date + 3
    and p.status not in ('Delivered', 'Delivered / Paid')
    and not exists (select 1 from public.studio_project_archive a where a.project_id = p.id);
$$;
revoke all on function studio_sharing.upcoming_projects(timestamptz) from public, anon, authenticated;

-- Only cron may issue tickets. No email addresses, project details or permanent
-- credentials travel with a request. The route claims a single eligible reminder.
create function studio_sharing.dispatch_deadline_reminders() returns void
language plpgsql security invoker set search_path = '' as $$
declare
  item record;
  ticket text;
  local_time time := (now() at time zone 'America/New_York')::time;
begin
  if local_time < time '09:00' or local_time >= time '20:00' then return; end if;

  insert into studio_sharing.deadline_reminders(project_id, due_date)
    select p.project_id, p.due_date from studio_sharing.upcoming_projects(now()) p
    on conflict (project_id, due_date) do nothing;

  for item in
    select r.project_id, r.due_date
    from studio_sharing.deadline_reminders r
    join studio_sharing.upcoming_projects(now()) p using (project_id, due_date)
    where r.sent_at is null
      and (r.first_send_at is null or r.first_send_at > now() - interval '23 hours')
      and (r.issued_at is null or r.issued_at <= now() - interval '10 minutes')
    order by r.issued_at nulls first, r.due_date, r.project_id
    limit 40 for update of r skip locked
  loop
    ticket := encode(extensions.gen_random_bytes(32), 'hex');
    update studio_sharing.deadline_reminders
      set ticket_hash = extensions.digest(ticket, 'sha256'), issued_at = now(), claimed_at = null
      where project_id = item.project_id and due_date = item.due_date;

    perform net.http_post(
      url := 'https://www.studiojproductions.net/api/project-reminders',
      headers := jsonb_build_object('Authorization', 'Bearer ' || ticket, 'Content-Type', 'application/json'),
      body := '{}'::jsonb, timeout_milliseconds := 25000);
  end loop;
end;
$$;
revoke all on function studio_sharing.dispatch_deadline_reminders() from public, anon, authenticated;

-- PostgREST callers have no access to the reminder table. Only a live, unused
-- 256-bit ticket can claim a row, and we recheck the current date/status/archive.
create function public.studio_claim_deadline_reminder(p_ticket text) returns jsonb
language sql volatile security definer set search_path = '' as $$
  update studio_sharing.deadline_reminders r
    set claimed_at = now(), first_send_at = coalesce(r.first_send_at, now()),
        title = coalesce(r.title, p.title)
    from studio_sharing.upcoming_projects(now()) p
    where r.project_id = p.project_id and r.due_date = p.due_date
      and length(p_ticket) = 64 and r.ticket_hash = extensions.digest(p_ticket, 'sha256')
      and r.issued_at > now() - interval '5 minutes' and r.claimed_at is null and r.sent_at is null
    returning jsonb_build_object('projectId', r.project_id, 'dueDate', r.due_date, 'title', r.title);
$$;

-- A confirmed rejection permits retry throughout the date window. Ambiguous
-- delivery is retried only within Resend's 24-hour idempotency-key lifetime.
create function public.studio_finish_deadline_reminder(p_ticket text, p_accepted boolean) returns boolean
language sql volatile security definer set search_path = '' as $$
  with finished as (
    update studio_sharing.deadline_reminders r
      set sent_at = case when p_accepted then now() end,
          first_send_at = case when not p_accepted and r.first_send_at = r.claimed_at then null else r.first_send_at end,
          ticket_hash = null
      where length(p_ticket) = 64 and r.ticket_hash = extensions.digest(p_ticket, 'sha256')
        and p_accepted is not null and r.claimed_at is not null and r.sent_at is null
        and r.issued_at > now() - interval '10 minutes'
      returning 1
  ) select exists (select 1 from finished);
$$;
revoke all on function public.studio_claim_deadline_reminder(text), public.studio_finish_deadline_reminder(text, boolean)
  from public, anon, authenticated;
grant execute on function public.studio_claim_deadline_reminder(text), public.studio_finish_deadline_reminder(text, boolean)
  to anon;

select cron.schedule('studio-owner-project-deadlines', '*/15 * * * *',
  'select studio_sharing.dispatch_deadline_reminders();');
notify pgrst, 'reload schema';
