"use client";

import { Info } from "lucide-react";
import { ALL_WORKFLOWS } from "@/data/types";
import { byPriority } from "@/lib/insights";
import { useDataset } from "@/lib/reference-date";
import {
  EXPOSURE_SCALE,
  IMPACT_SCALE,
  URGENCY_SCALE,
  scaleLabel,
  type PriorityLevel,
} from "@/lib/scoring";
import { priorityMeta } from "@/lib/ui";
import {
  Card,
  CardHeader,
  LowConfidenceFlag,
  MarketplaceChip,
  PriorityBadge,
} from "@/components/ui/primitives";

type ScaleRows = { score: number; label: string }[];

function Distribution({
  title,
  note,
  scale,
  values,
  unknownCount,
}: {
  title: string;
  note: string;
  scale: ScaleRows;
  values: (number | null)[];
  unknownCount?: number;
}) {
  const rows = [...scale].reverse().map((s) => ({
    key: String(s.score),
    label: `${s.score} ${s.label}`,
    count: values.filter((v) => v === s.score).length,
  }));
  if (unknownCount !== undefined) rows.push({ key: "u", label: "Unknown", count: unknownCount });
  const max = Math.max(...rows.map((r) => r.count), 1);
  return (
    <Card label={`${title} distribution`} className="p-5">
      <h3 className="text-[15px] font-semibold tracking-tight text-ink">{title}</h3>
      <p className="mt-0.5 text-[13px] text-mute">{note}</p>
      <ul className="mt-4 space-y-2">
        {rows.map((r) => (
          <li key={r.key} className="grid grid-cols-[7.5rem_1fr_1.5rem] items-center gap-3 text-[13px]">
            <span className={r.key === "u" ? "font-medium text-medium-ink" : "text-slate"}>{r.label}</span>
            <span className="h-1.5 rounded-full bg-wash" aria-hidden>
              <span
                className={`block h-full rounded-full ${r.key === "u" ? "bg-medium" : "bg-sonar"}`}
                style={{ width: `${(r.count / max) * 100}%` }}
              />
            </span>
            <span className="text-right font-semibold text-ink">{r.count}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

const KPI_NOT_MEASURED = [
  "Revenue at risk",
  "Failed or delayed orders",
  "Listings blocked or rejected",
  "Sync errors and retries",
  "Customer-facing incidents",
];

export function ImpactAnalysis() {
  const { open } = useDataset();

  const workflows = ALL_WORKFLOWS.map((name) => {
    const items = open.filter((c) => c.workflows.includes(name)).sort(byPriority);
    const top = items[0];
    const maxImpact = items.reduce((m, c) => Math.max(m, c.priority.impact), 0);
    return { name, items, top, maxImpact };
  })
    .filter((w) => w.items.length > 0)
    .sort((a, b) => b.top.priority.score - a.top.priority.score || b.items.length - a.items.length);

  return (
    <div className="space-y-5">
      <div className="flex gap-3 rounded-2xl border border-sonar/40 bg-sonar-soft px-4 py-3.5 text-[13.5px] leading-relaxed text-sonar-ink">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
        <p>
          <span className="font-semibold">This page shows potential impact, not measured impact.</span> Everything here
          comes from the scoring ratings, which are assessments. No customer operational data is connected, so no revenue,
          order-failure or other KPI figures are shown.
        </p>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-3">
        <Distribution
          title="Impact"
          note="How severe the consequences could be."
          scale={IMPACT_SCALE}
          values={open.map((c) => c.priority.impact)}
        />
        <Distribution
          title="Urgency"
          note="How soon action is needed, from the deadline."
          scale={URGENCY_SCALE}
          values={open.map((c) => c.priority.urgency.score)}
          unknownCount={open.filter((c) => c.priority.urgency.score === null).length}
        />
        <Distribution
          title="Exposure (estimated)"
          note="Generic estimate of how widely a change could reach."
          scale={EXPOSURE_SCALE}
          values={open.map((c) => c.priority.exposure)}
        />
      </div>

      <Card label="Business implications by workflow">
        <CardHeader
          title="Business implications by workflow"
          description="Which integration workflows open changes put at risk, most serious first."
        />
        <ul className="grid grid-cols-[minmax(0,1fr)] gap-4 p-5 lg:grid-cols-2">
          {workflows.map((w) => {
            const level: PriorityLevel = w.top.priority.level;
            return (
              <li key={w.name} className="rounded-xl border border-line">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-canvas px-4 py-3">
                  <div>
                    <h3 className="text-[15px] font-semibold tracking-tight text-ink">{w.name}</h3>
                    <p className="text-[13px] text-mute">
                      {w.items.length} open {w.items.length === 1 ? "change" : "changes"}. Highest assessed impact:{" "}
                      {w.maxImpact} of 5 ({scaleLabel(IMPACT_SCALE, w.maxImpact)})
                    </p>
                  </div>
                  <span
                    className="inline-flex items-center gap-2 text-[13px] text-slate"
                    title={`Highest priority in this workflow: ${priorityMeta[level].label}`}
                  >
                    Highest priority <PriorityBadge priority={w.top.priority} />
                  </span>
                </div>
                <ul className="divide-y divide-line">
                  {w.items.slice(0, 3).map((c) => (
                    <li key={c.id} className="space-y-1.5 px-4 py-3">
                      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1.5">
                        <p className="min-w-0 flex-1 text-[14px] font-semibold leading-snug text-ink">{c.title}</p>
                        <PriorityBadge priority={c.priority} />
                      </div>
                      <p className="text-[13px] leading-relaxed text-slate">{c.impact}</p>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px]">
                        <MarketplaceChip marketplace={c.marketplace} />
                        <LowConfidenceFlag change={c} />
                      </div>
                    </li>
                  ))}
                  {w.items.length > 3 ? (
                    <li className="px-4 py-2.5 text-[13px] text-mute">+{w.items.length - 3} more in the Change Explorer</li>
                  ) : null}
                </ul>
              </li>
            );
          })}
        </ul>
      </Card>

      <Card label="Measured customer KPI impact" className="border-dashed">
        <CardHeader
          title="Measured customer KPI impact"
          description="Not available yet. This needs real operational data from connected integrations."
        />
        <ul className="grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-5">
          {KPI_NOT_MEASURED.map((k) => (
            <li key={k} className="rounded-xl border border-dashed border-line-strong px-3.5 py-3">
              <p className="text-[13px] font-semibold text-ink">{k}</p>
              <p className="mt-1 text-[13px] italic text-mute">Not measured</p>
            </li>
          ))}
        </ul>
        <p className="px-5 pb-5 text-[13px] text-mute">
          These figures will only appear when they come from real data. They are never estimated from the scores above.
        </p>
      </Card>
    </div>
  );
}
