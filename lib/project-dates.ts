import type { Project } from "./studio";

const studioDay = new Intl.DateTimeFormat("en-CA", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  timeZone: "America/New_York",
});
const display = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});
export function todayInStudio(now = new Date()) {
  return studioDay.format(now);
}
export function validDate(value: string) {
  if (!/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + "T00:00:00Z");
  return (
    Number.isFinite(date.valueOf()) && date.toISOString().slice(0, 10) === value
  );
}
export function formatDate(value: string) {
  return display.format(new Date(value + "T00:00:00Z"));
}
export function isComplete(status: string) {
  return status === "Delivered" || status === "Delivered / Paid";
}
export function byPriority(a: Project, b: Project) {
  const completed = Number(isComplete(a.status)) - Number(isComplete(b.status));
  if (completed || isComplete(a.status)) return completed;
  if (!a.completion_date || !b.completion_date)
    return Number(!a.completion_date) - Number(!b.completion_date);
  return a.completion_date.localeCompare(b.completion_date);
}
