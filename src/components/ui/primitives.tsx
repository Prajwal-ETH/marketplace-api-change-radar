import type { ReactNode } from "react";
import { CircleAlert, CircleCheck, ShieldAlert, TriangleAlert } from "lucide-react";
import type { Marketplace, Severity, Status } from "@/data/demo";
import { marketplaceMeta, severityMeta, statusMeta } from "@/lib/ui";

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

const severityIcon = {
  critical: ShieldAlert,
  high: TriangleAlert,
  medium: CircleAlert,
  low: CircleCheck,
} as const;

export function SeverityBadge({ severity }: { severity: Severity }) {
  const meta = severityMeta[severity];
  const Icon = severityIcon[severity];
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${meta.pill}`}
    >
      <Icon className="size-3.5" aria-hidden />
      {meta.label}
    </span>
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

export function StatusBadge({ status }: { status: Status }) {
  const meta = statusMeta[status];
  return (
    <span className={`inline-flex items-center gap-1.5 text-[13px] font-medium ${meta.text}`}>
      <span className={`size-1.5 rounded-full ${meta.dot}`} aria-hidden />
      {status}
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

/** Stacked severity bar used in the risk overview and marketplace cards. */
export function SeverityBar({
  counts,
  height = "h-2",
}: {
  counts: Record<Severity, number>;
  height?: string;
}) {
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const order: Severity[] = ["critical", "high", "medium", "low"];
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
            className={`${severityMeta[s].bar} first:rounded-l-full last:rounded-r-full`}
            style={{ width: `${(counts[s] / total) * 100}%` }}
          />
        ) : null,
      )}
    </div>
  );
}
