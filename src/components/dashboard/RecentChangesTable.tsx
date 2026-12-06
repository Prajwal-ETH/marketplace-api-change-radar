"use client";

import { useState } from "react";
import type { Marketplace } from "@/data/types";
import { useDataset } from "@/lib/reference-date";
import { daysLabel, formatDate } from "@/lib/format";
import { marketplaceMeta, urgencyClass } from "@/lib/ui";
import {
  Card,
  CardHeader,
  MarketplaceChip,
  DimensionTags,
  LowConfidenceFlag,
  PriorityBadge,
  StatusBadge,
  WorkflowTags,
} from "@/components/ui/primitives";

type Filter = "all" | Marketplace;
const FILTERS: Filter[] = ["all", "shopify", "amazon", "ebay"];
const VISIBLE = 8;

function Deadline({ iso, days }: { iso: string | null; days: number | null }) {
  if (!iso || days === null) return <span className="whitespace-nowrap font-medium text-medium-ink">Unknown deadline</span>;
  return (
    <span className="flex flex-col items-start gap-1">
      <span className="whitespace-nowrap font-medium text-ink">{formatDate(iso)}</span>
      <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${urgencyClass(days)}`}>{daysLabel(days)}</span>
    </span>
  );
}

export function RecentChangesTable() {
  const { changes } = useDataset();
  const [filter, setFilter] = useState<Filter>("all");

  const sorted = [...changes].sort((a, b) => (b.publishedOn ?? "").localeCompare(a.publishedOn ?? "") || a.title.localeCompare(b.title));
  const filtered = filter === "all" ? sorted : sorted.filter((c) => c.marketplace === filter);
  const rows = filtered.slice(0, VISIBLE);
  const countFor = (f: Filter) => (f === "all" ? sorted.length : sorted.filter((c) => c.marketplace === f).length);

  return (
    <Card label="Recent API changes">
      <CardHeader
        title="Latest published changes"
        description="Newest vendor publication first. Changes with no known publication date come last."
        action={
          <div role="group" aria-label="Filter by marketplace" className="hidden rounded-xl bg-wash p-1 sm:flex">
            {FILTERS.map((f) => (
              <button
                key={f}
                type="button"
                aria-pressed={filter === f}
                onClick={() => setFilter(f)}
                className={`rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors ${
                  filter === f ? "bg-surface text-ink shadow-sm" : "text-slate hover:text-ink"
                }`}
              >
                {f === "all" ? "All" : marketplaceMeta[f].short}{" "}
                <span className="ml-1.5 text-mute">{countFor(f)}</span>
              </button>
            ))}
          </div>
        }
      />

      {/* Filter for small screens */}
      <div className="px-5 pt-4 sm:hidden">
        <label htmlFor="mp-filter" className="sr-only">
          Filter by marketplace
        </label>
        <select
          id="mp-filter"
          value={filter}
          onChange={(e) => setFilter(e.target.value as Filter)}
          className="h-10 w-full rounded-xl border border-line bg-surface px-3 text-[14px] text-ink"
        >
          {FILTERS.map((f) => (
            <option key={f} value={f}>
              {f === "all" ? "All marketplaces" : marketplaceMeta[f].name} ({countFor(f)})
            </option>
          ))}
        </select>
      </div>

      {/* Desktop table */}
      <div className="mt-4 hidden overflow-x-auto lg:block">
        <table className="w-full min-w-[960px] border-collapse text-left text-[13.5px]">
          <thead>
            <tr className="border-y border-line bg-canvas text-[13px] text-mute">
              <th scope="col" className="px-5 py-2.5 font-medium">Change</th>
              <th scope="col" className="px-3 py-2.5 font-medium">Marketplace</th>
              <th scope="col" className="px-3 py-2.5 font-medium">Type</th>
              <th scope="col" className="px-3 py-2.5 font-medium">Priority</th>
              <th scope="col" className="px-3 py-2.5 font-medium">Affected workflows</th>
              <th scope="col" className="px-3 py-2.5 font-medium">Deadline</th>
              <th scope="col" className="px-5 py-2.5 font-medium">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((c) => (
              <tr key={c.id} className="align-top transition-colors hover:bg-canvas/70">
                <td className="max-w-[340px] px-5 py-3.5">
                  <p className="font-semibold leading-snug text-ink">{c.title}</p>
                  <p className="mt-1 line-clamp-2 text-[13px] leading-snug text-mute">{c.summary}</p>
                  <p className="mt-1 text-xs text-mute">
                    {c.id}{c.announced ? `, announced ${formatDate(c.announced)}` : c.deprecatedOn ? `, deprecated ${formatDate(c.deprecatedOn)}` : ""}
                  </p>
                </td>
                <td className="whitespace-nowrap px-3 py-3.5"><MarketplaceChip marketplace={c.marketplace} /></td>
                <td className="px-3 py-3.5 text-slate">{c.type}</td>
                <td className="px-3 py-3.5"><span className="flex flex-col items-start gap-1"><PriorityBadge priority={c.priority} /><DimensionTags priority={c.priority} /><LowConfidenceFlag change={c} /></span></td>
                <td className="px-3 py-3.5"><WorkflowTags items={c.workflows} /></td>
                <td className="px-3 py-3.5"><Deadline iso={c.deadline} days={c.daysToDeadline} /></td>
                <td className="whitespace-nowrap px-5 py-3.5"><StatusBadge change={c} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile and tablet cards */}
      <ul className="mt-4 divide-y divide-line border-t border-line lg:hidden">
        {rows.map((c) => (
          <li key={c.id} className="space-y-2.5 px-5 py-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <PriorityBadge priority={c.priority} />
              <StatusBadge change={c} />
            </div>
            <p className="font-semibold leading-snug text-ink">{c.title}</p>
            <p className="text-[13px] leading-snug text-mute">{c.summary}</p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px]">
              <MarketplaceChip marketplace={c.marketplace} />
              <span className="text-slate">{c.type}</span>
            </div>
            <WorkflowTags items={c.workflows} max={3} />
            <div className="flex items-center justify-between gap-3 text-[13px]">
              <Deadline iso={c.deadline} days={c.daysToDeadline} />
              <span className="text-xs text-mute">{c.id}</span>
            </div>
          </li>
        ))}
      </ul>

      <p className="border-t border-line px-5 py-3 text-[13px] text-mute">
        Showing {rows.length} of {filtered.length} verified records
      </p>
    </Card>
  );
}
