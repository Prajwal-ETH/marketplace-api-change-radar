"use client";

import { countByType, overview, PRIORITY_LEVELS } from "@/lib/insights";
import { useDataset } from "@/lib/reference-date";
import { priorityMeta } from "@/lib/ui";
import { Card, CardHeader, PriorityBar } from "@/components/ui/primitives";

export function PriorityOverview() {
  const { changes, open } = useDataset();
  const o = overview(changes);
  const total = o.open;
  const byType = countByType(open);
  const maxType = Math.max(...byType.map((t) => t.count), 1);

  const watch = [
    { label: "Overdue", value: o.overdue },
    { label: "Unknown deadline", value: o.unknownDeadlines },
    { label: "Low confidence", value: o.lowConfidence },
  ];

  return (
    <Card label="Priority overview">
      <CardHeader
        title="Priority overview"
        description={`${total} open changes by calculated priority score.`}
      />

      <div className="px-5 pt-5">
        <PriorityBar counts={o.levels} height="h-3" />
        <ul className="mt-4 divide-y divide-line">
          {PRIORITY_LEVELS.map((s) => (
            <li key={s} className="flex items-center gap-3 py-2.5">
              <span className={`size-2.5 rounded-full ${priorityMeta[s].bar}`} aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="text-[13.5px] font-semibold text-ink">
                  {priorityMeta[s].label}{" "}
                  <span className="font-normal text-mute">score {priorityMeta[s].range}</span>
                </p>
                <p className="text-xs text-mute">{priorityMeta[s].meaning}</p>
              </div>
              <p className="text-[15px] font-semibold text-ink">{o.levels[s]}</p>
              <p className="w-10 text-right text-[13px] text-mute">{Math.round((o.levels[s] / total) * 100)}%</p>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-2 border-t border-line px-5 py-4">
        <h3 className="text-[13px] font-semibold text-ink">Needs a closer look</h3>
        <ul className="mt-2.5 grid grid-cols-3 gap-2">
          {watch.map((w) => (
            <li key={w.label} className="rounded-xl border border-line bg-canvas px-3 py-2">
              <p className="text-[20px] font-semibold leading-none text-ink">{w.value}</p>
              <p className="mt-1 text-xs leading-snug text-mute">{w.label}</p>
            </li>
          ))}
        </ul>
      </div>

      <div className="border-t border-line px-5 pb-5 pt-4">
        <h3 className="text-[13px] font-semibold text-ink">By change type</h3>
        <ul className="mt-3 space-y-2.5">
          {byType.map(({ type: t, count }) => {
            return (
              <li key={t} className="grid grid-cols-[8.5rem_1fr_1.5rem] items-center gap-3 text-[13px]">
                <span className="text-slate">{t}</span>
                <span className="h-1.5 rounded-full bg-wash">
                  <span
                    className="block h-full rounded-full bg-sonar"
                    style={{ width: `${(count / maxType) * 100}%` }}
                  />
                </span>
                <span className="text-right font-semibold text-ink">{count}</span>
              </li>
            );
          })}
        </ul>
      </div>
    </Card>
  );
}
