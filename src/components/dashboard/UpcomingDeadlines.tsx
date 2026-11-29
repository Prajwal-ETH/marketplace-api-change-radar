import { openChanges, withDeadline } from "@/lib/insights";
import { dayOfMonth, daysFromAsOf, daysLabel, monthShort } from "@/lib/format";
import { urgencyClass } from "@/lib/ui";
import { Card, CardHeader, MarketplaceChip } from "@/components/ui/primitives";

export function UpcomingDeadlines() {
  const items = withDeadline(openChanges).slice(0, 6);

  return (
    <Card label="Upcoming deadlines" className="flex flex-col">
      <CardHeader title="Upcoming deadlines" description="Next dates your team has to meet." />
      <ol className="mt-3 flex-1 divide-y divide-line px-5 pb-2">
        {items.map((c) => {
          const days = daysFromAsOf(c.deadline);
          return (
            <li key={c.id} className="flex items-start gap-3 py-3">
              <div className="w-11 shrink-0 rounded-lg border border-line bg-canvas py-1 text-center">
                <p className="text-[11px] font-medium leading-none text-mute">{monthShort(c.deadline)}</p>
                <p className="mt-0.5 text-[17px] font-semibold leading-none text-ink">{dayOfMonth(c.deadline)}</p>
              </div>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-[13.5px] font-semibold leading-snug text-ink">{c.title}</p>
                <p className="mt-1">
                  <MarketplaceChip marketplace={c.marketplace} />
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
