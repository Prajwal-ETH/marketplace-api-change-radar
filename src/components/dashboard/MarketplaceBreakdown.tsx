"use client";

import { MARKETPLACES, marketplaceSummary } from "@/lib/insights";
import { useDataset } from "@/lib/reference-date";
import { daysLabel, formatDate } from "@/lib/format";
import { marketplaceMeta } from "@/lib/ui";
import { Card, CardHeader, MarketplaceMark, PriorityBar } from "@/components/ui/primitives";

export function MarketplaceBreakdown() {
  const { changes } = useDataset();
  return (
    <Card label="Marketplace breakdown">
      <CardHeader title="Marketplace breakdown" description="Where open changes are concentrated." />
      <ul className="divide-y divide-line px-5 pb-2 pt-2">
        {MARKETPLACES.map((m) => {
          const s = marketplaceSummary(changes, m);
          return (
            <li key={m} className="py-4">
              <div className="flex items-center gap-3">
                <MarketplaceMark marketplace={m} />
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-semibold text-ink">{marketplaceMeta[m].name}</p>
                  <p className="text-xs text-mute">
                    {s.levels.critical + s.levels.high} of {s.count} are critical or high priority
                  </p>
                </div>
                <p className="text-[26px] font-semibold leading-none tracking-tight text-ink">{s.count}</p>
              </div>
              <div className="mt-3">
                <PriorityBar counts={s.levels} />
              </div>
              <dl className="mt-3 grid gap-x-6 gap-y-1 text-[13px] sm:grid-cols-2">
                <div>
                  <dt className="text-mute">Next deadline</dt>
                  <dd className="font-medium text-ink">
                    {s.next ? (
                      <>
                        {formatDate(s.next.deadline)}{" "}
                        <span className="font-normal text-mute">({daysLabel(s.next.daysToDeadline)})</span>
                      </>
                    ) : (
                      "None"
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-mute">Most affected workflow</dt>
                  <dd className="font-medium text-ink">{s.topWorkflow ? s.topWorkflow.name : "None"}</dd>
                </div>
              </dl>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
