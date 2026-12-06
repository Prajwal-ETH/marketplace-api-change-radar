import type { Change } from "@/data/types";

export type TimelineState =
  | "overdue"
  | "decommissioned"
  | "due_soon"
  | "extended"
  | "upcoming"
  | "unknown"
  | "resolved";

export const TIMELINE_STATES: TimelineState[] = [
  "overdue",
  "decommissioned",
  "due_soon",
  "upcoming",
  "extended",
  "unknown",
  "resolved",
];

export const timelineMeta: Record<TimelineState, { label: string; description: string; pill: string }> = {
  overdue: {
    label: "Overdue",
    description: "The deadline has passed and the vendor has not confirmed what happened. Check whether the API still works, was moved again, or affects you.",
    pill: "bg-critical-soft text-critical-ink",
  },
  decommissioned: {
    label: "Decommissioned",
    description: "The old API has been retired.",
    pill: "bg-ink/10 text-ink-2",
  },
  due_soon: {
    label: "Due soon",
    description: "The deadline is within 30 days.",
    pill: "bg-high-soft text-high-ink",
  },
  upcoming: {
    label: "Upcoming",
    description: "A deadline is more than 30 days away.",
    pill: "bg-wash text-slate",
  },
  extended: {
    label: "Deadline extended",
    description: "The deadline moved. The new date is shown.",
    pill: "bg-sonar-soft text-sonar-ink",
  },
  unknown: {
    label: "Unknown deadline",
    description: "No deadline in the source data. None is assumed.",
    pill: "bg-medium-soft text-medium-ink",
  },
  resolved: {
    label: "Resolved",
    description: "Closed. No further action needed.",
    pill: "bg-low-soft text-low-ink",
  },
};

/** One state per record, using only what the data actually says. Never infers a deadline. */
export function timelineState(c: Change): TimelineState {
  if (c.status === "Closed") return "resolved";
  if (c.lifecycle?.state === "decommissioned") return "decommissioned";
  if (c.deadline === null) return "unknown";
  if (c.daysToDeadline !== null && c.daysToDeadline < 0) return "overdue";
  if (c.lifecycle?.state === "extended") return "extended";
  if (c.daysToDeadline !== null && c.daysToDeadline <= 30) return "due_soon";
  return "upcoming";
}

export const yesNoUnknown = (v: boolean | undefined) => (v === undefined ? "Unknown" : v ? "Yes" : "No");
