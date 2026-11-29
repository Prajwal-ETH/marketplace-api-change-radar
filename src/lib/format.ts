import { DEMO_AS_OF } from "@/data/demo";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function parts(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return { y, m, d };
}

function dayNumber(iso: string) {
  const { y, m, d } = parts(iso);
  return Math.round(Date.UTC(y, m - 1, d) / 86_400_000);
}

/** e.g. "19 Dec 2026" — deterministic, no locale or timezone surprises. */
export function formatDate(iso: string) {
  const { y, m, d } = parts(iso);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

export function monthShort(iso: string) {
  return MONTHS[parts(iso).m - 1];
}

export function dayOfMonth(iso: string) {
  return parts(iso).d;
}

/** Days from the demo reference date to the given ISO date. */
export function daysFromAsOf(iso: string) {
  return dayNumber(iso) - dayNumber(DEMO_AS_OF);
}

export function daysLabel(n: number) {
  if (n < 0) return `${-n} days overdue`;
  if (n === 0) return "Today";
  if (n === 1) return "Tomorrow";
  return `in ${n} days`;
}
