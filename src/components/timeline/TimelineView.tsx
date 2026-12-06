"use client";

import { useMemo, useState } from "react";
import { CalendarOff, CircleHelp } from "lucide-react";
import type { Change } from "@/data/types";
import { useDataset } from "@/lib/reference-date";
import { dayOfMonth, daysLabel, daysText, formatDate, monthShort, monthYear } from "@/lib/format";
import { TIMELINE_STATES, timelineMeta, timelineState, type TimelineState } from "@/lib/timeline";
import { byPriority } from "@/lib/insights";
import { urgencyClass } from "@/lib/ui";
import {
  Card,
  DimensionTags,
  LowConfidenceFlag,
  MarketplaceChip,
  PriorityBadge,
} from "@/components/ui/primitives";
import { ChangeDrawer } from "@/components/explorer/ChangeDrawer";

type Filter = "all" | TimelineState;

type Section = { key: string; title: string; description?: string; items: Change[] };

/** Orders and groups the records. Dated items are grouped by month; nothing is ever given a made-up date. */
function buildSections(list: Change[]): Section[] {
  const by = (s: TimelineState) => list.filter((c) => timelineState(c) === s);
  const byDeadline = (a: Change, b: Change) => (a.deadline as string).localeCompare(b.deadline as string);
  const sections: Section[] = [];

  const overdue = by("overdue").sort(byDeadline);
  if (overdue.length) sections.push({ key: "overdue", title: "Overdue", description: timelineMeta.overdue.description, items: overdue });

  const deco = by("decommissioned").sort(byDeadline);
  if (deco.length)
    sections.push({ key: "decommissioned", title: "Decommissioned", description: timelineMeta.decommissioned.description, items: deco });

  const soon = by("due_soon").sort(byDeadline);
  if (soon.length)
    sections.push({ key: "due_soon", title: "Due soon", description: timelineMeta.due_soon.description, items: soon });

  const dated = [...by("upcoming"), ...by("extended")].sort(byDeadline);
  const months = new Map<string, Change[]>();
  for (const c of dated) {
    const k = monthYear(c.deadline as string);
    months.set(k, [...(months.get(k) ?? []), c]);
  }
  for (const [k, items] of months) sections.push({ key: `m-${k}`, title: k, items });

  const unknown = by("unknown").sort(byPriority);
  if (unknown.length)
    sections.push({ key: "unknown", title: "Unknown deadline", description: timelineMeta.unknown.description, items: unknown });

  const resolved = by("resolved").sort(byPriority);
  if (resolved.length)
    sections.push({ key: "resolved", title: "Resolved", description: timelineMeta.resolved.description, items: resolved });

  return sections;
}

function DateBlock({ change, state }: { change: Change; state: TimelineState }) {
  if (!change.deadline) {
    return (
      <div className="grid w-12 shrink-0 place-items-center rounded-lg border border-dashed border-line-strong bg-canvas py-2 text-mute" aria-hidden>
        {state === "resolved" ? <CalendarOff className="size-4" /> : <CircleHelp className="size-4" />}
      </div>
    );
  }
  return (
    <div className="w-12 shrink-0 rounded-lg border border-line bg-canvas py-1 text-center" aria-hidden>
      <p className="text-[11px] font-medium leading-none text-mute">{monthShort(change.deadline)}</p>
      <p className="mt-0.5 text-[17px] font-semibold leading-none text-ink">{dayOfMonth(change.deadline)}</p>
    </div>
  );
}

function Detail({ change, state }: { change: Change; state: TimelineState }) {
  const days = change.daysToDeadline;
  if (state === "resolved") return <span className="text-mute">Closed</span>;
  if (state === "unknown")
    return <span className="font-medium text-medium-ink">No deadline published by the vendor</span>;
  if (days === null) return null;
  if (state === "decommissioned" && days < 0) {
    // Vendor-confirmed removal: a neutral "ago", not an "overdue" alarm.
    return (
      <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="whitespace-nowrap text-slate">{formatDate(change.deadline as string)}</span>
        <span className="whitespace-nowrap rounded-full bg-wash px-2 py-0.5 text-xs font-semibold text-slate">
          decommissioned {daysText(-days)} ago
        </span>
      </span>
    );
  }
  return (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <span className="whitespace-nowrap text-slate">{formatDate(change.deadline as string)}</span>
      <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${urgencyClass(days)}`}>
        {daysLabel(days)}
      </span>
      {change.deadlineHistory.length > 0 ? (
        <span className="text-xs text-mute">
          moved from {formatDate(change.deadlineHistory[change.deadlineHistory.length - 1].deadline)}
        </span>
      ) : null}
    </span>
  );
}

export function TimelineView() {
  const { changes } = useDataset();
  const [filter, setFilter] = useState<Filter>("all");
  const [openId, setOpenId] = useState<string | null>(null);

  const counts = useMemo(() => {
    const out = Object.fromEntries(TIMELINE_STATES.map((s) => [s, 0])) as Record<TimelineState, number>;
    for (const c of changes) out[timelineState(c)] += 1;
    return out;
  }, [changes]);

  const visible = useMemo(
    () => (filter === "all" ? changes : changes.filter((c) => timelineState(c) === filter)),
    [changes, filter],
  );
  const sections = useMemo(() => buildSections(visible), [visible]);
  const ordered = useMemo(() => sections.flatMap((s) => s.items), [sections]);

  const openIndex = openId ? ordered.findIndex((c) => c.id === openId) : -1;
  const openChange = openIndex >= 0 ? ordered[openIndex] : null;

  const closeDrawer = () => {
    const id = openId;
    setOpenId(null);
    window.setTimeout(() => {
      const els = Array.from(document.querySelectorAll<HTMLElement>(`[data-record-trigger="${id}"]`));
      els.find((el) => el.offsetParent !== null)?.focus();
    }, 0);
  };

  const tabs: { value: Filter; label: string; count: number }[] = [
    { value: "all", label: "All", count: changes.length },
    ...TIMELINE_STATES.filter((s) => counts[s] > 0).map((s) => ({
      value: s as Filter,
      label: timelineMeta[s].label,
      count: counts[s],
    })),
  ];

  return (
    <div className="space-y-5">
      <Card className="p-3 sm:p-4" label="Timeline filter">
        <div role="group" aria-label="Filter by deadline status" className="flex flex-wrap gap-1.5">
          {tabs.map((t) => (
            <button
              key={t.value}
              type="button"
              aria-pressed={filter === t.value}
              onClick={() => setFilter(t.value)}
              className={`rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors ${
                filter === t.value ? "bg-ink text-canvas" : "bg-wash text-slate hover:text-ink"
              }`}
            >
              {t.label}{" "}
              <span className={`ml-1.5 ${filter === t.value ? "opacity-70" : "text-mute"}`}>{t.count}</span>
            </button>
          ))}
        </div>
      </Card>

      {sections.map((s) => (
        <Card key={s.key} label={s.title} className="overflow-hidden">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-line bg-canvas px-5 py-3">
            <h2 className="text-[15px] font-semibold tracking-tight text-ink">
              {s.title} <span className="ml-1 text-[13px] font-normal text-mute">{s.items.length}</span>
            </h2>
            {s.description ? <p className="text-[13px] text-mute">{s.description}</p> : null}
          </div>
          <ol className="divide-y divide-line">
            {s.items.map((c) => {
              const state = timelineState(c);
              return (
                <li key={c.id}>
                  <button
                    type="button"
                    data-record-trigger={c.id}
                    onClick={() => setOpenId(c.id)}
                    className={`flex w-full items-start gap-4 px-5 py-4 text-left transition-colors hover:bg-canvas ${
                      state === "resolved" ? "opacity-75" : ""
                    }`}
                  >
                    <DateBlock change={c} state={state} />
                    <span className="min-w-0 flex-1 space-y-1.5">
                      <span className="block font-semibold leading-snug text-ink">{c.title}</span>
                      <span className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[13px]">
                        <MarketplaceChip marketplace={c.marketplace} />
                        <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${timelineMeta[state].pill}`}>
                          {timelineMeta[state].label}
                        </span>
                        <DimensionTags priority={c.priority} />
                        <LowConfidenceFlag change={c} />
                      </span>
                      <span className="block text-[13px]">
                        <Detail change={c} state={state} />
                      </span>
                    </span>
                    <span className="shrink-0 pt-0.5">
                      <PriorityBadge priority={c.priority} />
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </Card>
      ))}

      {openChange ? (
        <ChangeDrawer
          change={openChange}
          position={openIndex + 1}
          total={ordered.length}
          onClose={closeDrawer}
          onPrev={openIndex > 0 ? () => setOpenId(ordered[openIndex - 1].id) : null}
          onNext={openIndex < ordered.length - 1 ? () => setOpenId(ordered[openIndex + 1].id) : null}
        />
      ) : null}
    </div>
  );
}
