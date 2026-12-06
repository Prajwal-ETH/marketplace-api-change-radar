"use client";

import { useMemo, useState } from "react";
import { ChevronDown, ChevronRight, RotateCcw, Search, SearchX, X } from "lucide-react";
import type { Change } from "@/data/types";
import { useDataset } from "@/lib/reference-date";
import { MARKETPLACES, PRIORITY_LEVELS, typesIn } from "@/lib/insights";
import { TIMELINE_STATES, timelineMeta, timelineState } from "@/lib/timeline";
import {
  EMPTY_FILTERS,
  SORT_OPTIONS,
  hasActiveFilters,
  matchesFilters,
  matchesQuery,
  sortChanges,
  type FilterKey,
  type Filters,
  type SortKey,
} from "@/lib/explorer";
import { daysLabel, formatDate } from "@/lib/format";
import { marketplaceMeta, priorityMeta, urgencyClass } from "@/lib/ui";
import {
  Card,
  MarketplaceChip,
  DimensionTags,
  LowConfidenceFlag,
  PriorityBadge,
  StatusBadge,
  WorkflowTags,
} from "@/components/ui/primitives";
import { FilterMenu, type FilterOption } from "./FilterMenu";
import { ChangeDrawer } from "./ChangeDrawer";

const FILTER_LABELS: Record<FilterKey, string> = {
  marketplace: "Marketplace",
  priority: "Priority",
  type: "Change type",
  status: "Status",
};

function valueLabel(key: FilterKey, value: string) {
  if (key === "marketplace") return marketplaceMeta[value as keyof typeof marketplaceMeta].name;
  if (key === "status") return timelineMeta[value as keyof typeof timelineMeta].label;
  if (key === "priority") return priorityMeta[value as keyof typeof priorityMeta].label;
  return value;
}

/** ", announced 21 Jul 2025" / ", deprecated 28 Jan 2026" / "" when the vendor's date is unknown. */
function publishedLine(c: Change) {
  if (c.announced) return `, announced ${formatDate(c.announced)}`;
  if (c.deprecatedOn) return `, deprecated ${formatDate(c.deprecatedOn)}`;
  return "";
}

function DeadlineCell({ iso, days, closed }: { iso: string | null; days: number | null; closed?: boolean }) {
  if (!iso || days === null) return <span className="whitespace-nowrap font-medium text-medium-ink">Unknown deadline</span>;
  return (
    <span className="flex flex-col items-start gap-1">
      <span className="whitespace-nowrap font-medium text-ink">{formatDate(iso)}</span>
      {closed ? null : (
        <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${urgencyClass(days)}`}>
          {daysLabel(days)}
        </span>
      )}
    </span>
  );
}

export function ChangeExplorer({ initialQuery = "" }: { initialQuery?: string }) {
  const { changes } = useDataset();
  const [query, setQuery] = useState(initialQuery);
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [sort, setSort] = useState<SortKey>("risk-desc");
  const [openId, setOpenId] = useState<string | null>(null);

  const results = useMemo(
    () => sortChanges(changes.filter((c) => matchesQuery(c, query) && matchesFilters(c, filters)), sort),
    [changes, query, filters, sort],
  );

  /** Facet counts: how many records each option would show given everything else that is applied. */
  const optionsFor = <K extends FilterKey>(
    key: K,
    values: Filters[K],
    pick: (c: Change) => string,
    label: (v: string) => string,
    swatch?: (v: string) => string,
  ): FilterOption<Filters[K][number]>[] => {
    const others = { ...filters, [key]: [] };
    const pool = changes.filter((c) => matchesQuery(c, query) && matchesFilters(c, others));
    return (values as string[]).map((v) => ({
      value: v as Filters[K][number],
      label: label(v),
      count: pool.filter((c) => pick(c) === v).length,
      swatch: swatch?.(v),
    }));
  };

  const setFilter = <K extends FilterKey>(key: K, next: Filters[K]) =>
    setFilters((f) => ({ ...f, [key]: next }));
  const removeValue = (key: FilterKey, value: string) =>
    setFilters((f) => ({ ...f, [key]: (f[key] as string[]).filter((v) => v !== value) }));

  const filtersActive = hasActiveFilters(filters);
  const anyActive = filtersActive || query.trim() !== "";
  const reset = () => {
    setQuery("");
    setFilters(EMPTY_FILTERS);
  };

  const closeDrawer = () => {
    const id = openId;
    setOpenId(null);
    // After the dialog unmounts, return focus to the (visible) trigger for the record that was open,
    // even when it was opened with the mouse.
    window.setTimeout(() => {
      const triggers = Array.from(document.querySelectorAll<HTMLElement>(`[data-record-trigger="${id}"]`));
      triggers.find((el) => el.offsetParent !== null)?.focus();
    }, 0);
  };

  const openIndex = openId ? results.findIndex((c) => c.id === openId) : -1;
  const openChange = openIndex >= 0 ? results[openIndex] : null;

  const chips = (Object.keys(filters) as FilterKey[]).flatMap((key) =>
    (filters[key] as string[]).map((value) => ({ key, value })),
  );

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <Card className="p-4 sm:p-5" label="Search and filters">
        <div className="relative">
          <label htmlFor="explorer-search" className="sr-only">
            Search changes
          </label>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-mute" aria-hidden />
          <input
            id="explorer-search"
            type="text"
            inputMode="search"
            autoComplete="off"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search title, area or workflow"
            className="h-12 w-full rounded-xl border border-line bg-canvas pl-11 pr-11 text-[15px] text-ink placeholder:text-mute focus:border-sonar focus:bg-surface focus:outline-none focus:ring-4 focus:ring-sonar/15"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-mute hover:bg-wash hover:text-ink"
            >
              <X className="size-4" aria-hidden />
            </button>
          ) : null}
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
          <FilterMenu
            label={FILTER_LABELS.marketplace}
            selected={filters.marketplace}
            onChange={(v) => setFilter("marketplace", v)}
            options={optionsFor(
              "marketplace",
              MARKETPLACES,
              (c) => c.marketplace,
              (v) => marketplaceMeta[v as keyof typeof marketplaceMeta].name,
              (v) => marketplaceMeta[v as keyof typeof marketplaceMeta].swatch,
            )}
          />
          <FilterMenu
            label={FILTER_LABELS.priority}
            selected={filters.priority}
            onChange={(v) => setFilter("priority", v)}
            alignRight
            options={optionsFor(
              "priority",
              PRIORITY_LEVELS,
              (c) => c.priority.level,
              (v) => `${priorityMeta[v as keyof typeof priorityMeta].label} (${priorityMeta[v as keyof typeof priorityMeta].range})`,
              (v) => priorityMeta[v as keyof typeof priorityMeta].bar,
            )}
          />
          <FilterMenu
            label={FILTER_LABELS.type}
            selected={filters.type}
            onChange={(v) => setFilter("type", v)}
            options={optionsFor("type", typesIn(changes), (c) => c.type, (v) => v)}
          />
          <FilterMenu
            label={FILTER_LABELS.status}
            selected={filters.status}
            onChange={(v) => setFilter("status", v)}
            alignRight
            options={optionsFor(
              "status",
              TIMELINE_STATES.filter((s) => changes.some((c) => timelineState(c) === s)),
              (c) => timelineState(c),
              (v) => timelineMeta[v as keyof typeof timelineMeta].label,
            )}
          />

          <div className="col-span-2 sm:ml-auto sm:flex sm:items-center sm:gap-2">
            <label htmlFor="explorer-sort" className="sr-only">
              Sort by
            </label>
            <span className="hidden text-[13px] text-mute sm:inline" aria-hidden>
              Sort by
            </span>
            <div className="relative">
              <select
                id="explorer-sort"
                value={sort}
                onChange={(e) => setSort(e.target.value as SortKey)}
                className="h-10 w-full appearance-none rounded-xl border border-line bg-surface pl-3 pr-9 text-[14px] font-medium text-ink-2 hover:bg-canvas sm:w-auto"
              >
                {SORT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-mute" aria-hidden />
            </div>
          </div>
        </div>

        {chips.length > 0 ? (
          <ul className="mt-3 flex flex-wrap items-center gap-2" aria-label="Active filters">
            {chips.map(({ key, value }) => (
              <li key={`${key}-${value}`}>
                <button
                  type="button"
                  onClick={() => removeValue(key, value)}
                  aria-label={`Remove filter ${FILTER_LABELS[key]}: ${valueLabel(key, value)}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-line bg-wash py-1 pl-3 pr-2 text-[13px] font-medium text-ink-2 hover:border-line-strong"
                >
                  <span className="text-mute">{FILTER_LABELS[key]}:</span>
                  {valueLabel(key, value)}
                  <X className="size-3.5 text-mute" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </Card>

      {/* Results */}
      <Card label="Results" className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-3.5">
          <p className="text-[14px] text-slate" aria-live="polite" role="status">
            <span className="font-semibold text-ink">{results.length}</span>{" "}
            {results.length === 1 ? "matching record" : "matching records"}
            <span className="text-mute"> of {changes.length} verified records</span>
          </p>
          {anyActive ? (
            <button
              type="button"
              onClick={reset}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13px] font-semibold text-sonar-ink hover:bg-sonar-soft"
            >
              <RotateCcw className="size-3.5" aria-hidden />
              Reset all
            </button>
          ) : null}
        </div>

        {results.length === 0 ? (
          <div className="grid place-items-center px-6 py-16 text-center">
            <span className="grid size-12 place-items-center rounded-2xl bg-wash text-mute">
              <SearchX className="size-6" aria-hidden />
            </span>
            <h2 className="mt-4 text-[16px] font-semibold text-ink">No changes match your search</h2>
            <p className="mt-1 max-w-sm text-[14px] text-slate">
              Try fewer words or remove a filter. Search looks at titles, API areas, workflows, actions and more.
            </p>
            <button
              type="button"
              onClick={reset}
              className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-ink px-4 text-[14px] font-semibold text-canvas hover:opacity-90"
            >
              <RotateCcw className="size-4" aria-hidden />
              Reset search and filters
            </button>
          </div>
        ) : (
          <>
            {/* Wide screens: table */}
            <div className="hidden min-[1360px]:block">
              <table className="w-full table-fixed border-collapse text-left text-[14px]">
                <colgroup>
                  <col />
                  <col className="w-[164px]" />
                  <col className="w-[116px]" />
                  <col className="w-[128px]" />
                  <col className="w-[132px]" />
                  <col className="w-[136px]" />
                  <col className="w-9" />
                </colgroup>
                <thead>
                  <tr className="border-b border-line bg-canvas text-[13px] text-mute">
                    <th scope="col" className="px-5 py-2.5 font-medium">Change</th>
                    <th scope="col" className="px-3 py-2.5 font-medium">Marketplace</th>
                    <th scope="col" className="px-3 py-2.5 font-medium">Type</th>
                    <th scope="col" className="px-3 py-2.5 font-medium">Priority</th>
                    <th scope="col" className="px-3 py-2.5 font-medium">Deadline</th>
                    <th scope="col" className="px-3 py-2.5 font-medium">Status</th>
                    <th scope="col" className="w-10 py-2.5 pr-4"><span className="sr-only">Open</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {results.map((c) => (
                    <tr
                      key={c.id}
                      onClick={() => setOpenId(c.id)}
                      className="cursor-pointer align-top transition-colors hover:bg-canvas"
                    >
                      <td className="px-5 py-4">
                        <button
                          type="button"
                          data-record-trigger={c.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            setOpenId(c.id);
                          }}
                          className="text-left font-semibold leading-snug text-ink hover:text-sonar-ink"
                        >
                          {c.title}
                        </button>
                        <p className="mt-1 line-clamp-2 text-[13px] leading-snug text-mute">{c.summary}</p>
                        <p className="mt-1 text-xs text-mute">{c.id}{publishedLine(c)}</p>
                      </td>
                      <td className="px-3 py-4">
                        <MarketplaceChip marketplace={c.marketplace} />
                        <p className="mt-1 break-words text-xs leading-snug text-mute">{c.apiService}</p>
                      </td>
                      <td className="px-3 py-4 text-slate">{c.type}</td>
                      <td className="whitespace-nowrap px-3 py-4">
                        <span className="flex flex-col items-start gap-1.5">
                          <PriorityBadge priority={c.priority} />
                          <DimensionTags priority={c.priority} />
                          <LowConfidenceFlag change={c} />
                        </span>
                      </td>
                      <td className="px-3 py-4"><DeadlineCell iso={c.deadline} days={c.daysToDeadline} closed={c.status === "Closed"} /></td>
                      <td className="whitespace-nowrap px-3 py-4"><StatusBadge change={c} /></td>
                      <td className="py-4 pr-4 text-mute"><ChevronRight className="size-4" aria-hidden /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Smaller screens: cards */}
            <ul className="grid grid-cols-1 divide-y divide-line md:grid-cols-2 md:divide-y-0 min-[1360px]:hidden">
              {results.map((c) => (
                <li key={c.id} className="md:border-b md:border-line md:odd:border-r">
                  <button
                    type="button"
                    data-record-trigger={c.id}
                    onClick={() => setOpenId(c.id)}
                    className="block h-full w-full space-y-2.5 px-5 py-4 text-left transition-colors hover:bg-canvas"
                  >
                    <span className="flex flex-wrap items-center justify-between gap-2">
                      <PriorityBadge priority={c.priority} />
                      <StatusBadge change={c} />
                    </span>
                    <span className="block font-semibold leading-snug text-ink">{c.title}</span>
                    <span className="line-clamp-3 block text-[13px] leading-snug text-mute">{c.summary}</span>
                    <span className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px]">
                      <MarketplaceChip marketplace={c.marketplace} />
                      <span className="text-slate">{c.apiService}</span>
                      <span className="text-slate">{c.type}</span>
                    </span>
                    <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <DimensionTags priority={c.priority} />
                      <LowConfidenceFlag change={c} />
                    </span>
                    <WorkflowTags items={c.workflows} max={3} />
                    <span className="flex items-center justify-between gap-3 text-[13px]">
                      <DeadlineCell iso={c.deadline} days={c.daysToDeadline} closed={c.status === "Closed"} />
                      <span className="text-xs text-mute">{c.id}{publishedLine(c)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </Card>

      {openChange ? (
        <ChangeDrawer
          change={openChange}
          position={openIndex + 1}
          total={results.length}
          onClose={closeDrawer}
          onPrev={openIndex > 0 ? () => setOpenId(results[openIndex - 1].id) : null}
          onNext={openIndex < results.length - 1 ? () => setOpenId(results[openIndex + 1].id) : null}
        />
      ) : null}
    </div>
  );
}
