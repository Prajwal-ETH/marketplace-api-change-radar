"use client";

import { overview, PRIORITY_LEVELS } from "@/lib/insights";
import { useDataset } from "@/lib/reference-date";
import { marketplaceMeta, priorityMeta } from "@/lib/ui";
import { Card } from "@/components/ui/primitives";

function Kpi({
  label,
  value,
  note,
  visual,
}: {
  label: string;
  value: string | number;
  note: string;
  visual?: React.ReactNode;
}) {
  return (
    <Card className="p-4 sm:p-5">
      <p className="text-[13px] font-medium leading-snug text-slate">{label}</p>
      <p className="mt-2 text-[28px] font-semibold leading-none tracking-tight text-ink sm:text-[34px]">{value}</p>
      <div className="mt-4 min-h-5">{visual}</div>
      <p className="mt-2 text-xs text-mute sm:text-[13px]">{note}</p>
    </Card>
  );
}

export function KpiCards() {
  const { changes } = useDataset();
  const o = overview(changes);

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      <Kpi
        label="Open changes"
        value={o.open}
        note={`${o.publishedLast90} published by vendors in the last 90 days`}
        visual={
          <div className="flex h-2 gap-0.5 overflow-hidden rounded-full bg-wash" aria-hidden>
            {o.byMarketplace.map((m) => (
              <div
                key={m.marketplace}
                className={marketplaceMeta[m.marketplace].swatch}
                style={{ width: `${(m.count / o.open) * 100}%` }}
              />
            ))}
          </div>
        }
      />
      <Kpi
        label="Critical and high priority"
        value={o.highPriority}
        note={`${o.levels.critical} critical, ${o.levels.high} high`}
        visual={
          <div className="flex h-2 gap-0.5 overflow-hidden rounded-full bg-wash" aria-hidden>
            {PRIORITY_LEVELS.map((s) => (
              <div
                key={s}
                className={priorityMeta[s].bar}
                style={{ width: `${(o.levels[s] / o.open) * 100}%` }}
              />
            ))}
          </div>
        }
      />
      <Kpi
        label="Due within 30 days"
        value={o.dueSoon}
        note={
          o.overdue > 0
            ? `${o.overdue} more already overdue`
            : o.earliestDays !== null
              ? `Earliest deadline is in ${o.earliestDays} days`
              : "No dated deadlines"
        }
        visual={
          o.dueSoon > 0 ? (
            <span className="inline-flex items-center rounded-full bg-critical-soft px-2 py-0.5 text-xs font-semibold text-critical-ink">
              Act first
            </span>
          ) : (
            <span className="inline-flex items-center rounded-full bg-wash px-2 py-0.5 text-xs font-semibold text-slate">
              Nothing due soon
            </span>
          )
        }
      />
      <Kpi
        label="Workflows affected"
        value={`${o.workflowsAffected} of ${o.workflowsTracked}`}
        note="Integration workflows touched by open changes"
        visual={
          <div className="flex gap-1" aria-hidden>
            {Array.from({ length: o.workflowsTracked }).map((_, i) => (
              <span
                key={i}
                className={`h-2 flex-1 rounded-full ${i < o.workflowsAffected ? "bg-sonar" : "bg-wash"}`}
              />
            ))}
          </div>
        }
      />
    </div>
  );
}
