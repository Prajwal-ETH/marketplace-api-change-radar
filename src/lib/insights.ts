import {
  ALL_WORKFLOWS,
  changes,
  type Change,
  type ChangeType,
  type Marketplace,
  type Severity,
} from "@/data/demo";
import { daysFromAsOf } from "@/lib/format";

export const SEVERITIES: Severity[] = ["critical", "high", "medium", "low"];
export const MARKETPLACES: Marketplace[] = ["shopify", "amazon", "ebay"];
export const CHANGE_TYPES: ChangeType[] = [
  "Breaking change",
  "Deprecation",
  "Behavior change",
  "New capability",
];

export const openChanges = changes.filter((c) => c.status !== "Closed");

export function countSeverity(list: Change[]) {
  const out: Record<Severity, number> = { critical: 0, high: 0, medium: 0, low: 0 };
  for (const c of list) out[c.severity] += 1;
  return out;
}

export function withDeadline(list: Change[]) {
  return list
    .filter((c): c is Change & { deadline: string } => c.deadline !== null)
    .sort((a, b) => a.deadline.localeCompare(b.deadline));
}

export function overview() {
  const sev = countSeverity(openChanges);
  const dated = withDeadline(openChanges);
  const dueSoon = dated.filter((c) => daysFromAsOf(c.deadline) <= 30);
  const newThisWeek = openChanges.filter((c) => daysFromAsOf(c.detected) >= -7).length;
  const workflowSet = new Set(openChanges.flatMap((c) => c.workflows));
  const byMarketplace = MARKETPLACES.map((m) => ({
    marketplace: m,
    count: openChanges.filter((c) => c.marketplace === m).length,
  }));
  return {
    open: openChanges.length,
    totalRecords: changes.length,
    sev,
    highRisk: sev.critical + sev.high,
    dueSoon: dueSoon.length,
    earliestDays: dated.length ? daysFromAsOf(dated[0].deadline) : null,
    newThisWeek,
    workflowsAffected: workflowSet.size,
    workflowsTracked: ALL_WORKFLOWS.length,
    byMarketplace,
  };
}

export function marketplaceSummary(m: Marketplace) {
  const list = openChanges.filter((c) => c.marketplace === m);
  const dated = withDeadline(list);
  const wf = new Map<string, number>();
  for (const c of list) for (const w of c.workflows) wf.set(w, (wf.get(w) ?? 0) + 1);
  const top = [...wf.entries()].sort((a, b) => b[1] - a[1])[0];
  return {
    count: list.length,
    sev: countSeverity(list),
    next: dated[0] ?? null,
    topWorkflow: top ? { name: top[0], count: top[1] } : null,
  };
}

export function countByType(list: Change[]) {
  return CHANGE_TYPES.map((t) => ({ type: t, count: list.filter((c) => c.type === t).length }));
}
