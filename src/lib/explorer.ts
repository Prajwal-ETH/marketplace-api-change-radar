import type { Change, ChangeType, Marketplace, Severity, Status } from "@/data/demo";
import { daysFromAsOf } from "@/lib/format";
import { marketplaceMeta, severityMeta } from "@/lib/ui";

export type Filters = {
  marketplace: Marketplace[];
  severity: Severity[];
  type: ChangeType[];
  status: Status[];
};
export type FilterKey = keyof Filters;

export const EMPTY_FILTERS: Filters = { marketplace: [], severity: [], type: [], status: [] };
export const STATUSES: Status[] = ["New", "In review", "Planned", "Closed"];

export type SortKey = "risk-desc" | "risk-asc" | "deadline" | "latest";
export const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "risk-desc", label: "Highest risk" },
  { value: "risk-asc", label: "Lowest risk" },
  { value: "deadline", label: "Nearest deadline" },
  { value: "latest", label: "Latest announced" },
];

const RANK: Record<Severity, number> = { critical: 4, high: 3, medium: 2, low: 1 };

/** Everything a person might reasonably type to find a record, lower-cased. */
function haystack(c: Change) {
  return [
    c.id,
    c.title,
    marketplaceMeta[c.marketplace].name,
    c.marketplace,
    c.apiService,
    c.apiArea,
    c.impact,
    c.workflows.join(" "),
    c.type,
    c.action,
    c.migrationPath,
    c.status,
    severityMeta[c.severity].label,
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
    (f.severity.length === 0 || f.severity.includes(c.severity)) &&
    (f.type.length === 0 || f.type.includes(c.type)) &&
    (f.status.length === 0 || f.status.includes(c.status))
  );
}

export const announcedOrDetected = (c: Change) => c.announced ?? c.detected;

/** Deadline in days from the demo date; records with no deadline sort last. */
const deadlineKey = (c: Change) => (c.deadline ? daysFromAsOf(c.deadline) : Number.POSITIVE_INFINITY);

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
        return RANK[b.severity] - RANK[a.severity] || byDeadline(a, b) || tieBreak(a, b);
      case "risk-asc":
        return RANK[a.severity] - RANK[b.severity] || byDeadline(a, b) || tieBreak(a, b);
      case "deadline":
        return byDeadline(a, b) || RANK[b.severity] - RANK[a.severity] || tieBreak(a, b);
      case "latest":
        return announcedOrDetected(b).localeCompare(announcedOrDetected(a)) || tieBreak(a, b);
    }
  });
}

export function hasActiveFilters(f: Filters) {
  return f.marketplace.length + f.severity.length + f.type.length + f.status.length > 0;
}
