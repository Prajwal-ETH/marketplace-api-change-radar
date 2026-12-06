"use client";

import { useMemo, useState } from "react";
import type { Change, Marketplace } from "@/data/types";
import { useDataset } from "@/lib/reference-date";
import { daysLabel, formatDate } from "@/lib/format";
import { marketplaceMeta, priorityMeta, urgencyClass } from "@/lib/ui";
import {
  Card,
  CardHeader,
  ConfidenceText,
  DimensionTags,
  LowConfidenceFlag,
  MarketplaceChip,
  PriorityBadge,
} from "@/components/ui/primitives";

const CX = 240;
const CY = 240;
const R = 190;
const R_MIN = 32;
const MAX_DAYS = 180;
const RINGS = [30, 60, 90, 180];

const SECTORS: { id: Marketplace; start: number }[] = [
  { id: "shopify", start: -90 },
  { id: "amazon", start: 30 },
  { id: "ebay", start: 150 },
];

// Round to 2 decimals so server and browser always print identical numbers (avoids hydration mismatches).
const round = (n: number) => Math.round(n * 100) / 100;
const rad = (deg: number) => (deg * Math.PI) / 180;
const radiusFor = (days: number) =>
  round(R_MIN + (R - R_MIN) * Math.pow(Math.min(Math.max(days, 0), MAX_DAYS) / MAX_DAYS, 0.62));
const polar = (deg: number, r: number) => [
  round(CX + r * Math.cos(rad(deg))),
  round(CY + r * Math.sin(rad(deg))),
];

function wedge(start: number) {
  const [x1, y1] = polar(start, R);
  const [x2, y2] = polar(start + 120, R);
  return `M${CX} ${CY} L${x1} ${y1} A${R} ${R} 0 0 1 ${x2} ${y2} Z`;
}

type Plotted = { change: Change; x: number; y: number; days: number };

export function RiskRadar() {
  const { open: changes } = useDataset();
  const dated = useMemo(() => changes.filter((c) => c.deadline !== null), [changes]);

  const plotted = useMemo<Plotted[]>(() => {
    const out: Plotted[] = [];
    for (const sector of SECTORS) {
      const items = dated.filter((c) => c.marketplace === sector.id);
      items.forEach((change, i) => {
        // keep dots clear of the sector dividers (and the ring labels on the top axis)
        const PAD = 26;
        const angle =
          items.length === 1
            ? sector.start + 60
            : sector.start + PAD + (i / (items.length - 1)) * (120 - 2 * PAD);
        const days = change.daysToDeadline as number;
        const [x, y] = polar(angle, radiusFor(days));
        out.push({ change, x, y, days });
      });
    }
    return out;
  }, [dated]);

  const initial = useMemo(
    () =>
      [...dated].sort(
        (a, b) => b.priority.score - a.priority.score || (a.deadline as string).localeCompare(b.deadline as string),
      )[0]?.id ?? null,
    [dated],
  );
  const [activeId, setActiveId] = useState<string | null>(initial);
  const active = dated.find((c) => c.id === activeId) ?? null;
  const activeDays = active ? active.daysToDeadline : null;

  return (
    <Card label="Risk radar">
      <CardHeader
        title="Risk radar"
        description="Each dot is an open change, colored by priority. The closer to the center, the sooner the deadline."
      />

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 p-5 md:grid-cols-[minmax(0,1fr)_minmax(0,17.5rem)] md:items-start">
        <div>
          <div className="relative mx-auto aspect-square w-full max-w-[460px]">
            {/* slow sweep, sized to the outer ring */}
            <div
              aria-hidden
              className="radar-sweep pointer-events-none absolute rounded-full"
              style={{
                inset: `${((CX - R) / 480) * 100}%`,
                background:
                  "conic-gradient(from 0deg, transparent 0deg 292deg, var(--radar-sweep) 360deg)",
              }}
            />
            <svg viewBox="0 0 480 480" className="relative size-full" role="group" aria-label="Radar of open changes by marketplace and deadline">
              {/* sector tints */}
              {SECTORS.map((s) => (
                <path key={s.id} d={wedge(s.start)} style={{ fill: marketplaceMeta[s.id].cssVar, fillOpacity: "var(--sector-tint)" }} />
              ))}
              {/* act-now zone */}
              <circle cx={CX} cy={CY} r={radiusFor(30)} style={{ fill: "var(--color-critical)", fillOpacity: "var(--zone-tint)" }} />
              {/* rings */}
              {RINGS.map((d) => (
                <circle
                  key={d}
                  cx={CX}
                  cy={CY}
                  r={radiusFor(d)}
                  fill="none"
                  stroke="var(--color-line-strong)"
                  strokeWidth={1}
                  strokeDasharray={d === 180 ? undefined : "3 4"}
                />
              ))}
              {/* sector dividers */}
              {SECTORS.map((s) => {
                const [x, y] = polar(s.start, R);
                return <line key={s.id} x1={CX} y1={CY} x2={x} y2={y} stroke="var(--color-line-strong)" strokeWidth={1} />;
              })}
              {/* ring labels, centered on the top axis with a halo so they stay legible */}
              {RINGS.map((d) => (
                <text
                  key={d}
                  x={CX}
                  y={CY - radiusFor(d) + 4}
                  textAnchor="middle"
                  fontSize={11}
                  fontWeight={500}
                  className="fill-mute"
                  stroke="var(--color-surface)"
                  strokeWidth={4}
                  strokeLinejoin="round"
                  paintOrder="stroke"
                >
                  {d === 180 ? "180d+" : `${d}d`}
                </text>
              ))}
              {/* center */}
              <circle cx={CX} cy={CY} r={R_MIN - 6} fill="var(--color-surface)" stroke="var(--color-line-strong)" />
              <text x={CX} y={CY + 4} textAnchor="middle" fontSize={11} fontWeight={600} className="fill-slate">
                Today
              </text>

              {/* sector labels */}
              {SECTORS.map((s) => {
                const mid = s.start + 60;
                const [lx, ly] = polar(mid, 206);
                const anchor = s.id === "amazon" ? "middle" : s.id === "shopify" ? "start" : "end";
                const count = dated.filter((c) => c.marketplace === s.id).length;
                return (
                  <text key={s.id} x={lx} y={ly} textAnchor={anchor} className="fill-ink">
                    <tspan fontSize={14} fontWeight={600}>
                      {marketplaceMeta[s.id].short === "Amazon" ? "Amazon SP-API" : marketplaceMeta[s.id].name}
                    </tspan>
                    <tspan x={lx} dy={16} fontSize={12} className="fill-mute">
                      {count} open
                    </tspan>
                  </text>
                );
              })}

              {/* change dots */}
              {plotted.map(({ change, x, y, days }) => {
                const meta = priorityMeta[change.priority.level];
                const isActive = change.id === activeId;
                return (
                  <g
                    key={change.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`${meta.label} priority, score ${change.priority.score}: ${change.title}, ${daysLabel(days)}`}
                    aria-pressed={isActive}
                    onMouseEnter={() => setActiveId(change.id)}
                    onFocus={() => setActiveId(change.id)}
                    onClick={() => setActiveId(change.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setActiveId(change.id);
                      }
                    }}
                    className="cursor-pointer outline-none [&:focus-visible>circle:first-child]:stroke-sonar"
                  >
                    <circle cx={x} cy={y} r={16} fill="transparent" stroke="transparent" strokeWidth={2} />
                    {isActive ? (
                      <circle cx={x} cy={y} r={meta.dot + 6} fill="none" stroke="var(--color-ink)" strokeWidth={1.5} />
                    ) : null}
                    <circle cx={x} cy={y} r={meta.dot} fill={meta.cssVar} stroke="var(--color-surface)" strokeWidth={2} />
                  </g>
                );
              })}
            </svg>
          </div>

          {changes.length > dated.length ? (
            <p className="mt-3 text-center text-xs text-mute">
              {changes.length - dated.length} open {changes.length - dated.length === 1 ? "change has" : "changes have"} an
              unknown deadline and {changes.length - dated.length === 1 ? "is" : "are"} not plotted.
            </p>
          ) : null}
          <ul className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[13px] text-slate" aria-label="Legend">
            {(["critical", "high", "medium", "low"] as const).map((s) => (
              <li key={s} className="flex items-center gap-1.5">
                <span
                  className="rounded-full"
                  style={{ width: priorityMeta[s].dot * 2 - 2, height: priorityMeta[s].dot * 2 - 2, background: priorityMeta[s].cssVar }}
                  aria-hidden
                />
                {priorityMeta[s].label}
              </li>
            ))}
          </ul>
        </div>

        {/* Selected change */}
        <div aria-live="polite" className="rounded-xl border border-line bg-canvas p-4">
          {active ? (
            <>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <PriorityBadge priority={active.priority} />
                <MarketplaceChip marketplace={active.marketplace} />
              </div>
              <h3 className="mt-3 text-[15px] font-semibold leading-snug text-ink">{active.title}</h3>
              <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-mute">
                {active.id}
                <DimensionTags priority={active.priority} />
                <LowConfidenceFlag change={active} />
              </p>

              <dl className="mt-4 space-y-3 text-[13px]">
                <div>
                  <dt className="font-semibold text-ink">Deadline</dt>
                  <dd className="mt-0.5 flex flex-wrap items-center gap-2 text-slate">
                    {formatDate(active.deadline as string)}
                    {activeDays !== null ? (
                      <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${urgencyClass(activeDays)}`}>
                        {daysLabel(activeDays)}
                      </span>
                    ) : null}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold text-ink">Confidence</dt>
                  <dd className="mt-0.5 text-slate">
                    <ConfidenceText confidence={active.assessment.confidence} />
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold text-ink">Business impact</dt>
                  <dd className="mt-0.5 text-slate">{active.impact}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-ink">Affected workflows</dt>
                  <dd className="mt-1 flex flex-wrap gap-1">
                    {active.workflows.map((w) => (
                      <span key={w} className="rounded-md bg-surface px-1.5 py-0.5 text-xs font-medium text-slate ring-1 ring-line">
                        {w}
                      </span>
                    ))}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold text-ink">Required action</dt>
                  <dd className="mt-0.5 text-slate">{active.action}</dd>
                </div>
              </dl>
            </>
          ) : (
            <p className="text-[13px] text-mute">Select a dot to see its impact and required action.</p>
          )}
        </div>
      </div>
    </Card>
  );
}
