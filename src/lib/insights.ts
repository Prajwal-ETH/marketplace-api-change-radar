import { ALL_WORKFLOWS, type Change, type ChangeType, type Marketplace } from "@/data/types";
import { LEVEL_ORDER, type PriorityLevel } from "@/lib/scoring";

export const PRIORITY_LEVELS: PriorityLevel[] = LEVEL_ORDER;
export const MARKETPLACES: Marketplace[] = ["shopify", "amazon", "ebay"];
/** Display order for change types. Only the types that exist in the data are ever shown. */
const TYPE_ORDER: ChangeType[] = [
  "Deprecation",
  "Removal",
  "Breaking change",
  "New requirement",
  "Security change",
  "Schema change",
  "Behavior change",
  "New capability",
];
export const typesIn = (list: Change[]) => TYPE_ORDER.filter((t) => list.some((c) => c.type === t));

/*
 * Every function here takes the list to work on. The list comes from useDataset(), which scores it
 * against the current reference date, so nothing in this file knows what "today" is.
 */

/** Unresolved changes. Everything on the dashboard counts these. */
export const openOf = (changes: Change[]) => changes.filter((c) => c.status !== "Closed");

export function countPriority(list: Change[]) {
  const out: Record<PriorityLevel, number> = { critical: 0, high: 0, medium: 0, low: 0 };
  for (const c of list) out[c.priority.level] += 1;
  return out;
}

export function withDeadline(list: Change[]) {
  return list
    .filter((c): c is Change & { deadline: string; daysToDeadline: number } => c.deadline !== null)
    .sort((a, b) => a.deadline.localeCompare(b.deadline));
}

const deadlineKey = (c: Change) => c.daysToDeadline ?? Number.POSITIVE_INFINITY;

/** Highest calculated score first; ties go to the nearest deadline, then title. */
export function byPriority(a: Change, b: Change) {
  const da = deadlineKey(a);
  const db = deadlineKey(b);
  return (
    b.priority.score - a.priority.score ||
    (da === db ? 0 : da < db ? -1 : 1) ||
    a.title.localeCompare(b.title)
  );
}

export function topPriorities(list: Change[], n: number) {
  return [...list].sort(byPriority).slice(0, n);
}

export function overview(changes: Change[]) {
  const open = openOf(changes);
  const levels = countPriority(open);
  const dated = withDeadline(open);
  const upcoming = dated.filter((c) => c.daysToDeadline >= 0);
  const overdue = dated.filter((c) => c.daysToDeadline < 0);
  const dueSoon = upcoming.filter((c) => c.daysToDeadline <= 30);
  const workflowSet = new Set(open.flatMap((c) => c.workflows));
  return {
    open: open.length,
    totalRecords: changes.length,
    levels,
    highPriority: levels.critical + levels.high,
    dueSoon: dueSoon.length,
    overdue: overdue.length,
    earliestDays: upcoming.length ? upcoming[0].daysToDeadline : null,
    unknownDeadlines: open.filter((c) => c.deadline === null).length,
    lowConfidence: open.filter((c) => c.assessment.confidence === "Low").length,
    publishedLast90: open.filter((c) => c.daysSincePublished !== null && c.daysSincePublished >= 0 && c.daysSincePublished <= 90).length,
    workflowsAffected: workflowSet.size,
    workflowsTracked: ALL_WORKFLOWS.length,
    byMarketplace: MARKETPLACES.map((m) => ({
      marketplace: m,
      count: open.filter((c) => c.marketplace === m).length,
    })),
  };
}

export function marketplaceSummary(changes: Change[], m: Marketplace) {
  const list = openOf(changes).filter((c) => c.marketplace === m);
  const nextDated = withDeadline(list).filter((c) => c.daysToDeadline >= 0);
  const wf = new Map<string, number>();
  for (const c of list) for (const w of c.workflows) wf.set(w, (wf.get(w) ?? 0) + 1);
  const top = [...wf.entries()].sort((a, b) => b[1] - a[1])[0];
  return {
    count: list.length,
    levels: countPriority(list),
    next: nextDated[0] ?? null,
    topWorkflow: top ? { name: top[0], count: top[1] } : null,
  };
}

export function countByType(list: Change[]) {
  return typesIn(list).map((t) => ({ type: t, count: list.filter((c) => c.type === t).length }));
}
