import type { Change, ChangeType, Marketplace } from "@/data/types";
import type { PriorityLevel } from "@/lib/scoring";
import { timelineMeta, timelineState, type TimelineState } from "@/lib/timeline";
import { marketplaceMeta, priorityMeta } from "@/lib/ui";

export type Filters = {
  marketplace: Marketplace[];
  priority: PriorityLevel[];
  type: ChangeType[];
  /** Change status: the derived timeline state (Upcoming, Due soon, Overdue...). */
  status: TimelineState[];
};
export type FilterKey = keyof Filters;

export const EMPTY_FILTERS: Filters = { marketplace: [], priority: [], type: [], status: [] };

export type SortKey = "risk-desc" | "risk-asc" | "deadline" | "latest";
export const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "risk-desc", label: "Highest priority" },
  { value: "risk-asc", label: "Lowest priority" },
  { value: "deadline", label: "Nearest deadline" },
  { value: "latest", label: "Latest announced" },
];

/** Everything a person might reasonably type to find a record, lower-cased. */
function haystack(c: Change) {
  return [
    c.id,
    c.title,
    marketplaceMeta[c.marketplace].name,
    c.marketplace,
    c.apiService,
    c.summary,
    c.affected.join(" "),
    c.whoAffected,
    c.deadlineNote,
    c.unknowns.join(" "),
    c.sources.map((x) => x.publisher).join(" "),
    c.impact,
    c.workflows.join(" "),
    c.type,
    c.action,
    c.migrationPath,
    priorityMeta[c.priority.level].label,
    `priority ${c.priority.score}`,
    c.priority.urgency.label,
    timelineMeta[timelineState(c)].label,
    `${c.assessment.confidence} confidence`,
    c.assessment.confidence === "Low" ? "low confidence" : "",
    c.priority.provisional ? "provisional" : "",
  ]
    .filter(Boolean)
    .join(" \n ")
    .toLowerCase();
}

/** Every word typed must appear somewhere (partial matches allowed). */
export function matchesQuery(c: Change, query: string) {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (terms.length === 0) return true;
  const h = haystack(c);
  return terms.every((t) => h.includes(t));
}

export function matchesFilters(c: Change, f: Filters) {
  return (
    (f.marketplace.length === 0 || f.marketplace.includes(c.marketplace)) &&
    (f.priority.length === 0 || f.priority.includes(c.priority.level)) &&
    (f.type.length === 0 || f.type.includes(c.type)) &&
    (f.status.length === 0 || f.status.includes(timelineState(c)))
  );
}

/** The date the vendor published the change. Unknown dates sort last. */
export const publishedKey = (c: Change) => c.publishedOn ?? "";

/** Deadline in days from the reference date; records with no deadline sort last. */
const deadlineKey = (c: Change) => c.daysToDeadline ?? Number.POSITIVE_INFINITY;

export function sortChanges(list: Change[], key: SortKey) {
  const byDeadline = (a: Change, b: Change) => {
    const da = deadlineKey(a);
    const db = deadlineKey(b);
    return da === db ? 0 : da < db ? -1 : 1;
  };
  const tieBreak = (a: Change, b: Change) => a.title.localeCompare(b.title);

  return [...list].sort((a, b) => {
    switch (key) {
      case "risk-desc":
        return b.priority.score - a.priority.score || byDeadline(a, b) || tieBreak(a, b);
      case "risk-asc":
        return a.priority.score - b.priority.score || byDeadline(a, b) || tieBreak(a, b);
      case "deadline":
        return byDeadline(a, b) || b.priority.score - a.priority.score || tieBreak(a, b);
      case "latest":
        return publishedKey(b).localeCompare(publishedKey(a)) || tieBreak(a, b);
    }
  });
}

export function hasActiveFilters(f: Filters) {
  return f.marketplace.length + f.priority.length + f.type.length + f.status.length > 0;
}
