"use client";

import { useState } from "react";
import type { Project } from "@/lib/studio";
import { usePanelGlide } from "./usePanelGlide";

const monthLabel = new Intl.DateTimeFormat("en-US", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
const days = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

export function DeskCalendar({
  projects,
  today,
}: {
  projects: Project[];
  today: string;
}) {
  const [year, month] = today.split("-").map(Number);
  const [offset, setOffset] = useState(0);
  const start = new Date(Date.UTC(year, month - 1 + offset, 1));
  const prefix = start.toISOString().slice(0, 7);
  const monthGrid = usePanelGlide<HTMLDivElement>(prefix, offset);
  const lastDay = new Date(Date.UTC(year, month + offset, 0)).getUTCDate();
  const deadlines = new Set(projects.map((p) => p.completion_date));
  return (
    <section className="desk-calendar" aria-label="Projected completion dates">
      <div className="calendar-head">
        <strong aria-live="polite">{monthLabel.format(start)}</strong>
        <div>
          <button
            type="button"
            aria-label="Previous month"
            onClick={() => setOffset(offset - 1)}
          >
            ‹
          </button>
          <button
            type="button"
            aria-label="Next month"
            onClick={() => setOffset(offset + 1)}
          >
            ›
          </button>
        </div>
      </div>
      <div className="calendar-grid" ref={monthGrid}>
        {days.map((name) => (
          <abbr key={name} title={name}>
            {name.slice(0, 2)}
          </abbr>
        ))}
        {Array.from({ length: lastDay }, (_, index) => {
          const number = index + 1;
          const date = prefix + "-" + String(number).padStart(2, "0");
          return (
            <time
              key={date}
              dateTime={date}
              aria-current={date === today ? "date" : undefined}
              style={
                index === 0
                  ? { gridColumnStart: start.getUTCDay() + 1 }
                  : undefined
              }
            >
              {number}
              {deadlines.has(date) && (
                <>
                  <i aria-hidden="true" />
                  <span className="sr-only"> project due</span>
                </>
              )}
            </time>
          );
        })}
      </div>
      <small>
        <i aria-hidden="true" /> Project due
      </small>
    </section>
  );
}
