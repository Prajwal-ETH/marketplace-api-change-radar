"use client";

import { withDeadline } from "@/lib/insights";
import { useDataset } from "@/lib/reference-date";
import { dayOfMonth, daysLabel, monthShort } from "@/lib/format";
import { urgencyClass } from "@/lib/ui";
import { Card, CardHeader, MarketplaceChip, PriorityBadge } from "@/components/ui/primitives";

export function UpcomingDeadlines() {
  const { open } = useDataset();
  const items = withDeadline(open).slice(0, 6);

  return (
    <Card label="Upcoming deadlines" className="flex flex-col">
      <CardHeader title="Upcoming deadlines" description="Earliest dates first. Overdue items are listed at the top." />
      <ol className="mt-3 flex-1 divide-y divide-line px-5 pb-2">
        {items.map((c) => {
          const days = c.daysToDeadline;
          return (
            <li key={c.id} className="flex items-start gap-3 py-3">
              <div className="w-11 shrink-0 rounded-lg border border-line bg-canvas py-1 text-center">
                <p className="text-[11px] font-medium leading-none text-mute">{monthShort(c.deadline)}</p>
                <p className="mt-0.5 text-[17px] font-semibold leading-none text-ink">{dayOfMonth(c.deadline)}</p>
              </div>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-[13.5px] font-semibold leading-snug text-ink">{c.title}</p>
                <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <MarketplaceChip marketplace={c.marketplace} />
                  <PriorityBadge priority={c.priority} />
                </p>
              </div>
              <span
                className={`mt-0.5 shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${urgencyClass(days)}`}
              >
                {daysLabel(days)}
              </span>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}
