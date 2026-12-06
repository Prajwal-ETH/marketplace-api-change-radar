"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { topPriorities } from "@/lib/insights";
import { useDataset } from "@/lib/reference-date";
import { daysLabel, formatDate } from "@/lib/format";
import { urgencyClass } from "@/lib/ui";
import {
  Card,
  CardHeader,
  DimensionTags,
  LowConfidenceFlag,
  MarketplaceChip,
  PriorityBadge,
} from "@/components/ui/primitives";

export function TopPriorities() {
  const { open } = useDataset();
  const items = topPriorities(open, 5);

  return (
    <Card label="Highest-priority changes">
      <CardHeader
        title="Highest-priority changes"
        description="Open changes ranked by calculated priority score."
        action={
          <Link
            href="/change-explorer"
            className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[13px] font-semibold text-sonar-ink hover:bg-sonar-soft"
          >
            See all <ArrowRight className="size-3.5" aria-hidden />
          </Link>
        }
      />
      <ol className="mt-3 divide-y divide-line px-5 pb-2">
        {items.map((c, i) => {
          const days = c.daysToDeadline;
          return (
            <li key={c.id}>
              <Link
                href={`/change-explorer?q=${encodeURIComponent(c.id)}`}
                className="grid gap-x-4 gap-y-2 rounded-lg py-3 hover:bg-canvas/70 md:grid-cols-[1.5rem_minmax(0,1fr)_auto_11rem] md:items-center"
              >
                <span className="hidden text-[13px] font-semibold text-mute md:block">{i + 1}</span>
                <span className="min-w-0">
                  <span className="block text-[14px] font-semibold leading-snug text-ink">{c.title}</span>
                  <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                    <MarketplaceChip marketplace={c.marketplace} />
                    <DimensionTags priority={c.priority} />
                    <LowConfidenceFlag change={c} />
                  </span>
                </span>
                <span className="md:justify-self-end">
                  <PriorityBadge priority={c.priority} />
                </span>
                <span className="flex flex-wrap items-center gap-2 text-[13px] md:justify-end">
                  {c.deadline && days !== null ? (
                    <>
                      <span className="whitespace-nowrap font-medium text-ink">{formatDate(c.deadline)}</span>
                      <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${urgencyClass(days)}`}>
                        {daysLabel(days)}
                      </span>
                    </>
                  ) : (
                    <span className="whitespace-nowrap rounded-full bg-medium-soft px-2 py-0.5 text-xs font-semibold text-medium-ink">
                      Unknown deadline
                    </span>
                  )}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}
