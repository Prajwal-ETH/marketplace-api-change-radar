import type { ReactNode } from "react";
import { CircleAlert, CircleCheck, CircleHelp, ShieldAlert, TriangleAlert } from "lucide-react";
import type { Change, Marketplace } from "@/data/types";
import { timelineMeta, timelineState } from "@/lib/timeline";
import type { Confidence, PriorityLevel, PriorityResult } from "@/lib/scoring";
import { marketplaceMeta, priorityMeta } from "@/lib/ui";

export function Card({
  className = "",
  children,
  label,
}: {
  className?: string;
  children: ReactNode;
  label?: string;
}) {
  return (
    <section
      aria-label={label}
      className={`rounded-2xl border border-line bg-surface shadow-[0_1px_2px_rgba(0,0,0,0.05)] ${className}`}
    >
      {children}
    </section>
  );
}

export function CardHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 px-5 pt-5">
      <div className="min-w-0">
        <h2 className="text-[15px] font-semibold tracking-tight text-ink">{title}</h2>
        {description ? <p className="mt-0.5 text-[13px] text-mute">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}

const priorityIcon = {
  critical: ShieldAlert,
  high: TriangleAlert,
  medium: CircleAlert,
  low: CircleCheck,
} as const;

/**
 * The one place a priority is drawn. Shows the level, and the calculated score when given.
 * A provisional score (deadline unknown) is a floor, so it is shown as "at least".
 */
export function PriorityBadge({
  priority,
  showScore = true,
}: {
  priority: PriorityResult;
  showScore?: boolean;
}) {
  const meta = priorityMeta[priority.level];
  const Icon = priorityIcon[priority.level];
  const label = priority.provisional
    ? `${meta.label}, provisional score of at least ${priority.score}`
    : `${meta.label}, score ${priority.score}`;
  return (
    <span
      title={label}
      aria-label={label}
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${meta.pill}`}
    >
      <Icon className="size-3.5" aria-hidden />
      {meta.label}
      {showScore ? (
        <span className="ml-0.5 border-l border-current/25 pl-1.5 tabular-nums" aria-hidden>
          {priority.provisional ? "≥" : ""}
          {priority.score}
        </span>
      ) : null}
    </span>
  );
}

/** Level-only badge for places that have just a level (e.g. legends). */
export function LevelBadge({ level }: { level: PriorityLevel }) {
  const meta = priorityMeta[level];
  const Icon = priorityIcon[level];
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${meta.pill}`}>
      <Icon className="size-3.5" aria-hidden />
      {meta.label}
    </span>
  );
}

/** Compact "I4 U3 E3": the three scoring dimensions. "?" = unknown. Exposure is an estimate. */
export function DimensionTags({ priority }: { priority: PriorityResult }) {
  const u = priority.urgency.score;
  const items = [
    { k: "I", v: String(priority.impact), full: `Impact ${priority.impact} of 5` },
    { k: "U", v: u === null ? "?" : String(u), full: u === null ? "Urgency unknown (no deadline)" : `Urgency ${u} of 5` },
    { k: "E", v: String(priority.exposure), full: `Exposure ${priority.exposure} of 5 (estimated)` },
  ];
  return (
    <span className="inline-flex items-center gap-2 text-xs text-mute" aria-label={items.map((i) => i.full).join(", ")}>
      {items.map((i) => (
        <span key={i.k} title={i.full} aria-hidden className="tabular-nums">
          {i.k}
          <span className={`ml-0.5 font-semibold ${i.v === "?" ? "text-medium-ink" : "text-ink-2"}`}>{i.v}</span>
        </span>
      ))}
    </span>
  );
}

/** Flags assessments we trust less. Only Low confidence is called out in lists. */
export function LowConfidenceFlag({ change }: { change: Pick<Change, "assessment"> }) {
  if (change.assessment.confidence !== "Low") return null;
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-medium-soft px-2 py-0.5 text-xs font-semibold text-medium-ink">
      <CircleHelp className="size-3.5" aria-hidden />
      Low confidence
    </span>
  );
}

export function ConfidenceText({ confidence }: { confidence: Confidence }) {
  return (
    <span className={confidence === "Low" ? "font-semibold text-medium-ink" : ""}>{confidence}</span>
  );
}

export function MarketplaceChip({ marketplace }: { marketplace: Marketplace }) {
  const meta = marketplaceMeta[marketplace];
  return (
    <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-2">
      <span className={`size-2 rounded-[3px] ${meta.swatch}`} aria-hidden />
      {meta.name}
    </span>
  );
}

export function MarketplaceMark({ marketplace }: { marketplace: Marketplace }) {
  const meta = marketplaceMeta[marketplace];
  return (
    <span
      aria-hidden
      className={`grid size-9 shrink-0 place-items-center rounded-[10px] text-[15px] font-bold ${meta.tint}`}
    >
      {meta.letter}
    </span>
  );
}

/** The change status derived from official dates and lifecycle: Upcoming, Due soon, Overdue, and so on. */
export function StatusBadge({ change }: { change: Pick<Change, "status" | "deadline" | "daysToDeadline" | "lifecycle"> }) {
  const state = timelineState(change as Change);
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${timelineMeta[state].pill}`}
    >
      {timelineMeta[state].label}
    </span>
  );
}

export function WorkflowTags({ items, max = 2 }: { items: string[]; max?: number }) {
  const shown = items.slice(0, max);
  const rest = items.length - shown.length;
  return (
    <span className="flex flex-wrap gap-1">
      {shown.map((w) => (
        <span key={w} className="rounded-md bg-wash px-1.5 py-0.5 text-xs font-medium text-slate">
          {w}
        </span>
      ))}
      {rest > 0 ? (
        <span className="rounded-md bg-wash px-1.5 py-0.5 text-xs font-medium text-mute">
          +{rest}
        </span>
      ) : null}
    </span>
  );
}

/** Stacked bar of priority levels, used in the overview and marketplace cards. */
export function PriorityBar({
  counts,
  height = "h-2",
}: {
  counts: Record<PriorityLevel, number>;
  height?: string;
}) {
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const order: PriorityLevel[] = ["critical", "high", "medium", "low"];
  return (
    <div
      className={`flex w-full gap-0.5 overflow-hidden rounded-full bg-wash ${height}`}
      role="img"
      aria-label={order.map((s) => `${counts[s]} ${s}`).join(", ")}
    >
      {order.map((s) =>
        counts[s] > 0 ? (
          <div
            key={s}
            className={`${priorityMeta[s].bar} first:rounded-l-full last:rounded-r-full`}
            style={{ width: `${(counts[s] / total) * 100}%` }}
          />
        ) : null,
      )}
    </div>
  );
}
