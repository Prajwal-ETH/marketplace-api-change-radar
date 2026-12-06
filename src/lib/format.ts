const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function parts(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return { y, m, d };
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

export function daysLabel(n: number) {
  if (n < 0) return `${-n} ${-n === 1 ? "day" : "days"} overdue`;
  if (n === 0) return "Today";
  if (n === 1) return "Tomorrow";
  return `in ${n} days`;
}

const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** e.g. "December 2026" */
export function monthYear(iso: string) {
  const { y, m } = parts(iso);
  return `${MONTHS_LONG[m - 1]} ${y}`;
}

/** "1 day" / "5 days" */
export const daysText = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;
