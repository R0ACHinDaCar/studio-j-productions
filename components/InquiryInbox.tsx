"use client";

import { SelectionRail } from "./SelectionRail";
import { usePanelGlide } from "./usePanelGlide";
import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { setInquiryArchived } from "@/app/admin/inquiries";
import { inquiryBrief } from "@/lib/inquiry-brief";
import { validDate, formatDate } from "@/lib/project-dates";
import type { Lead } from "@/lib/studio";
import { PhoneField } from "./ClientFollowup";

const receivedDate = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "America/New_York",
});

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return children ? (
    <div>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  ) : null;
}

function InquiryCard({
  lead,
  onInvite,
  onShare,
  onMove,
}: {
  lead: Lead;
  onInvite: (lead: Lead) => void;
  onShare: (lead: Lead) => void;
  onMove: (message: string) => void;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const brief = inquiryBrief(lead);
  const title = [lead.service, brief.type].filter(Boolean).join(" · ");
  const scheduled =
    lead.date && (validDate(lead.date) ? formatDate(lead.date) : lead.date);

  async function move() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const result = await setInquiryArchived(lead.id, !lead.archived_at);
      if (result.error) setError(result.error);
      else {
        onMove(
          lead.archived_at
            ? "Inquiry restored to the inbox."
            : "Inquiry moved to the archive.",
        );
        router.refresh();
      }
    } catch {
      setError("Couldn’t move this inquiry. Try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <details className="inquiry-card" name="studio-inquiry">
      <summary>
        <span>
          <strong>{lead.name}</strong>
          <small>{title}</small>
        </span>
        <span className="inquiry-summary-meta">
          {(brief.range || brief.quote) && <b>{brief.range || brief.quote}</b>}
          <time dateTime={lead.created_at}>
            Received {receivedDate.format(new Date(lead.created_at))}
          </time>
        </span>
      </summary>
      <div className="desk-lead-body">
        <dl className="inquiry-facts">
          <Fact label="Shoot date">{scheduled || "To be decided"}</Fact>
          <Fact label="Location">{lead.location || "To be decided"}</Fact>
          <Fact label="Business">{brief.businessName}</Fact>
          <Fact label="Reel focus">{brief.reelFocus}</Fact>
          <Fact label="Call to action">{brief.reelCta}</Fact>
          <Fact label="Found through">{brief.promotionSource}</Fact>
          <Fact label="Package">{brief.tier}</Fact>
          <Fact label={brief.offer ? "Offer price" : "Estimated price"}>
            {brief.range}
          </Fact>
          <Fact label="Coverage">{brief.coverage}</Fact>
          <Fact label="Delivery timing">{brief.timing}</Fact>
          <Fact label="Format">{brief.format}</Fact>
          <Fact label="Creative direction">{brief.direction}</Fact>
          <Fact label="Budget">{brief.budget}</Fact>
        </dl>
        {brief.request && (
          <div className="inquiry-group">
            <h3>Project idea</h3>
            <p>{brief.request}</p>
          </div>
        )}
        {brief.deliverables.length > 0 && (
          <div className="inquiry-group">
            <h3>Requested deliverables</h3>
            <ul>
              {brief.deliverables.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          </div>
        )}
        {brief.additionalRequest && (
          <div className="inquiry-group">
            <h3>Additional deliverables to quote</h3>
            <p>{brief.additionalRequest}</p>
          </div>
        )}
        {brief.extras.length > 0 && (
          <div className="inquiry-group">
            <h3>Extras</h3>
            <p>{brief.extras.join(" · ")}</p>
          </div>
        )}
        {brief.notes && (
          <div className="inquiry-group">
            <h3>Client notes</h3>
            <p>{brief.notes}</p>
          </div>
        )}
        <dl className="inquiry-facts inquiry-contact">
          <Fact label="Email">
            <a href={"mailto:" + lead.email}>{lead.email}</a>
          </Fact>
          <Fact label="Phone">
            <PhoneField kind="inquiry" id={lead.id} phone={lead.phone} />
          </Fact>
        </dl>
        <div className="desk-actions">
          <a className="button ink small" href={"mailto:" + lead.email}>
            Reply by email
          </a>
          <button
            type="button"
            className="button outline small"
            onClick={() => onInvite(lead)}
          >
            Invite this client
          </button>
          <button
            type="button"
            className="quiet-button"
            onClick={() => onShare(lead)}
          >
            New one-off project
          </button>
          <button
            type="button"
            className="quiet-button inquiry-move"
            disabled={busy}
            onClick={move}
          >
            {busy
              ? "Moving…"
              : lead.archived_at
                ? "Restore to inbox"
                : "Archive inquiry"}
          </button>
        </div>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
      </div>
    </details>
  );
}

export function InquiryInbox({
  leads,
  onInvite,
  onShare,
}: {
  leads: Lead[];
  onInvite: (lead: Lead) => void;
  onShare: (lead: Lead) => void;
}) {
  const [archived, setArchived] = useState(false);
  const [notice, setNotice] = useState("");
  const records = leads.filter(
    (lead) => Boolean(lead.archived_at) === archived,
  );
  const folderContent = usePanelGlide<HTMLDivElement>(
    archived,
    Number(archived),
  );
  const archiveCount = leads.filter((lead) => lead.archived_at).length;
  return (
    <section aria-labelledby="desk-inquiries">
      <div className="desk-section-head inquiry-inbox-head">
        <h2 id="desk-inquiries">Project inquiries</h2>
        <SelectionRail
          className="inquiry-mailboxes"
          value={archived}
          label="Inquiry folders"
        >
          <button
            type="button"
            aria-pressed={!archived}
            onClick={() => {
              setArchived(false);
              setNotice("");
            }}
          >
            Inbox <span>{leads.length - archiveCount}</span>
          </button>
          <button
            type="button"
            aria-pressed={archived}
            onClick={() => {
              setArchived(true);
              setNotice("");
            }}
          >
            Archived <span>{archiveCount}</span>
          </button>
        </SelectionRail>
      </div>
      <div className="desk-sheet desk-leads" ref={folderContent}>
        {records.map((lead) => (
          <InquiryCard
            key={lead.id}
            lead={lead}
            onInvite={onInvite}
            onShare={onShare}
            onMove={setNotice}
          />
        ))}
        {!records.length && (
          <p className="desk-empty">
            {archived
              ? "No archived inquiries."
              : "New booking requests will appear here."}
          </p>
        )}
      </div>
      <p className="fine" role="status">
        {notice}
      </p>
    </section>
  );
}
