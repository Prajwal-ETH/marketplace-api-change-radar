"use client";

import { useEffect, useRef, type ReactNode } from "react";
import {
  ChevronDown,
  ChevronUp,
  CircleHelp,
  ExternalLink,
  Info,
  ShieldAlert,
  TriangleAlert,
  X,
} from "lucide-react";
import type { Change, Source } from "@/data/types";
import { daysLabel, daysText, formatDate } from "@/lib/format";
import {
  BAND_RANGE,
  EFFORT_SCALE,
  EXPOSURE_SCALE,
  IMPACT_SCALE,
  URGENCY_SCALE,
  WEIGHTS,
  scaleLabel,
} from "@/lib/scoring";
import { timelineMeta, timelineState, yesNoUnknown } from "@/lib/timeline";
import { priorityMeta, urgencyClass } from "@/lib/ui";
import { levelName } from "@/lib/format-priority";
import {
  ConfidenceText,
  MarketplaceChip,
  PriorityBadge,
  StatusBadge,
} from "@/components/ui/primitives";

const FOCUSABLE =
  'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])';

function NotRecorded() {
  return <span className="italic text-mute">Not recorded</span>;
}

function Field({ label, children }: { label: string; children?: ReactNode }) {
  return (
    <div>
      <dt className="text-[13px] font-semibold text-ink">{label}</dt>
      <dd className="mt-0.5 text-[14px] leading-relaxed text-slate">{children ?? <NotRecorded />}</dd>
    </div>
  );
}

function Section({ title, tag, children }: { title: string; tag?: ReactNode; children: ReactNode }) {
  return (
    <section className="border-t border-line px-5 py-5 sm:px-6">
      <h3 className="mb-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] font-semibold text-mute">
        {title}
        {tag}
      </h3>
      {children}
    </section>
  );
}

const tagClass = "rounded-full px-2 py-0.5 text-[11px] font-semibold";
const VerifiedTag = () => (
  <span className={`${tagClass} bg-low-soft text-low-ink`}>From official sources</span>
);
const AssessmentTag = () => (
  <span className={`${tagClass} bg-sonar-soft text-sonar-ink`}>Change Radar analysis</span>
);
const UnknownTag = () => (
  <span className={`${tagClass} bg-medium-soft text-medium-ink`}>Not confirmed</span>
);

const ACCESS_LABEL: Record<Source["access"], string> = {
  opened: "Opened in full",
  excerpt: "Read as an official excerpt",
  unopened: "Linked, not opened",
};
const KIND_LABEL: Record<Source["kind"], string> = {
  announcement: "Announcement",
  schedule: "Schedule",
  "migration-guide": "Migration guide",
  documentation: "Documentation",
  "release-notes": "Release notes",
};
const isHttps = (u: string) => /^https:\/\//i.test(u);

/** 0-100 scale with the four priority bands and a marker at the score. */
function ScoreScale({ change }: { change: Change }) {
  const { score, level } = change.priority;
  const bands = (["low", "medium", "high", "critical"] as const).map((l) => {
    const [lo, hi] = BAND_RANGE[l];
    return { l, lo, width: l === "low" ? hi - lo + 1 : hi - lo + 1 };
  });
  return (
    <div aria-hidden className="mt-4">
      <div className="relative">
        <div className="flex h-2.5 gap-0.5 overflow-hidden rounded-full">
          {bands.map((b) => (
            <div
              key={b.l}
              className={`${priorityMeta[b.l].bar} ${b.l === level ? "opacity-100" : "opacity-30"}`}
              style={{ width: `${b.width}%` }}
            />
          ))}
        </div>
        <span
          className="absolute -top-1.5 h-5.5 w-[3px] -translate-x-1/2 rounded-full bg-ink ring-2 ring-surface"
          style={{ left: `${Math.min(Math.max(score, 1), 99)}%` }}
        />
      </div>
      <div className="relative mt-1.5 h-4 text-[11px] text-mute">
        {[0, 35, 55, 72, 100].map((t) => (
          <span
            key={t}
            className="absolute -translate-x-1/2 tabular-nums"
            style={{ left: `${t}%`, transform: t === 0 ? "none" : t === 100 ? "translateX(-100%)" : undefined }}
          >
            {t}
          </span>
        ))}
      </div>
    </div>
  );
}

function DimensionRow({
  name,
  weight,
  rating,
  ratingLabel,
  points,
  maxPoints,
  tag,
  why,
}: {
  name: string;
  weight: number;
  rating: string;
  ratingLabel: string;
  points: number;
  maxPoints: number;
  tag?: string;
  why: ReactNode;
}) {
  return (
    <li className="rounded-xl border border-line bg-canvas p-3.5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <p className="text-[14px] font-semibold text-ink">
          {name}
          {tag ? (
            <>
              {" "}
              <span className="ml-1 rounded-full bg-wash px-1.5 py-0.5 text-[11px] font-semibold text-mute">{tag}</span>
            </>
          ) : null}
        </p>
        <p className="text-[13px] text-slate">
          <span className="font-semibold text-ink">{rating}</span> {ratingLabel}
        </p>
      </div>
      <div className="mt-2 flex items-center gap-3">
        <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-wash" aria-hidden>
          <span className="block h-full rounded-full bg-sonar" style={{ width: `${(points / maxPoints) * 100}%` }} />
        </span>
        <span className="whitespace-nowrap text-xs tabular-nums text-mute">
          {points.toFixed(1)} of {maxPoints} points, weight {Math.round(weight * 100)}%
        </span>
      </div>
      <p className="mt-2 text-[13px] leading-relaxed text-slate">{why}</p>
    </li>
  );
}

function urgencyWhy(change: Change): string {
  const u = change.priority.urgency;
  const dl = change.deadline ? formatDate(change.deadline) : null;
  switch (u.state) {
    case "resolved":
      return "This change is resolved, so urgency no longer applies. It is counted as 1, the minimum.";
    case "unknown":
      return "No deadline is given in the source data, and none is assumed. Urgency is Unknown. For the score it is counted as 1 (the minimum), so the score shown is a floor, not a full assessment.";
    case "immediate":
      return `Immediate action has been confirmed, which sets urgency to 5.${dl ? ` Deadline: ${dl}.` : ""}`;
    case "overdue":
      return `The deadline (${dl}) passed ${daysText(-(u.daysRemaining ?? 0))} ago. Overdue is the top of the urgency scale (5), but overdue alone does not make a change Critical. Whether the API was really retired, still works or was extended should be confirmed.`;
    default:
      return `Deadline ${dl}, ${daysText(u.daysRemaining ?? 0)} remaining, which falls in the "${scaleLabel(URGENCY_SCALE, u.score ?? 1)}" band (${URGENCY_SCALE.find((x) => x.score === u.score)?.meaning.replace(/\.$/, "")}).`;
  }
}

export function ChangeDrawer({
  change,
  position,
  total,
  onClose,
  onPrev,
  onNext,
}: {
  change: Change;
  position: number;
  total: number;
  onClose: () => void;
  onPrev: (() => void) | null;
  onNext: (() => void) | null;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  // Open: remember focus, lock page scroll, move focus into the dialog. Close: undo all three.
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtn.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onCloseRef.current();
        return;
      }
      if (e.key !== "Tab" || !panel.current) return;
      const items = Array.from(panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (el) => el.offsetParent !== null,
      );
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      if (previous && document.contains(previous)) previous.focus();
    };
  }, []);

  // Moving to another record: start at the top
  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
  }, [change.id]);

  const p = change.priority;
  const a = change.assessment;
  const state = timelineState(change);
  const days = change.daysToDeadline;
  const needsChecks = state === "overdue" || state === "decommissioned" || state === "extended";
  const uScore = p.urgency.score;
  const uForFormula = uScore ?? 1;

  return (
    <div className="fixed inset-0 z-50">
      <div onClick={onClose} className="drawer-overlay absolute inset-0 bg-black/50" aria-hidden />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-title"
        className="drawer-panel absolute inset-y-0 right-0 flex w-full flex-col bg-surface shadow-[-12px_0_40px_rgba(0,0,0,0.25)] sm:w-[600px] sm:border-l sm:border-line"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3 sm:px-5">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onPrev ?? undefined}
              disabled={!onPrev}
              aria-label="Previous record"
              className="grid size-9 place-items-center rounded-lg text-slate hover:bg-wash disabled:opacity-35"
            >
              <ChevronUp className="size-5" aria-hidden />
            </button>
            <button
              type="button"
              onClick={onNext ?? undefined}
              disabled={!onNext}
              aria-label="Next record"
              className="grid size-9 place-items-center rounded-lg text-slate hover:bg-wash disabled:opacity-35"
            >
              <ChevronDown className="size-5" aria-hidden />
            </button>
            <p className="ml-2 text-[13px] text-mute">
              {position} of {total} results
            </p>
          </div>
          <button
            ref={closeBtn}
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="grid size-9 place-items-center rounded-lg text-slate hover:bg-wash"
          >
            <X className="size-5" aria-hidden />
          </button>
        </div>

        <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {/* Title block */}
          <div className="px-5 pb-5 pt-5 sm:px-6">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <PriorityBadge priority={p} />
              <MarketplaceChip marketplace={change.marketplace} />
              <StatusBadge change={change} />
            </div>
            <h2 id="drawer-title" className="mt-3 text-[20px] font-semibold leading-snug tracking-tight text-ink">
              {change.title}
            </h2>
            <p className="mt-1 text-[13px] text-mute">
              {change.id}, {change.apiService}
            </p>
          </div>

          {/* ---------- Priority score: why this score ---------- */}
          <Section title="Priority score and why">
            <div className="flex flex-wrap items-end gap-x-4 gap-y-1">
              <p className="text-[44px] font-semibold leading-none tracking-tight text-ink tabular-nums">
                {p.provisional ? "≥" : ""}
                {p.score}
                <span className="ml-1 text-[18px] font-medium text-mute">/ 100</span>
              </p>
              <p className="pb-1 text-[14px] text-slate">
                <span className="font-semibold text-ink">{priorityMeta[p.level].label} priority</span>, score{" "}
                {priorityMeta[p.level].range}
                {p.provisional ? " (provisional)" : ""}
              </p>
            </div>
            <ScoreScale change={change} />

            {/* Callouts */}
            <div className="mt-3 space-y-2.5">
              {p.adjustments.map((adj) => (
                <div
                  key={adj.kind}
                  className={`flex gap-2.5 rounded-xl border px-3.5 py-3 text-[13px] leading-relaxed ${
                    adj.kind === "critical_override"
                      ? "border-critical/40 bg-critical-soft text-critical-ink"
                      : "border-sonar/40 bg-sonar-soft text-sonar-ink"
                  }`}
                >
                  {adj.kind === "critical_override" ? (
                    <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
                  ) : (
                    <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
                  )}
                  <p>
                    <span className="font-semibold">
                      {adj.kind === "critical_override" ? "Critical override applied. " : "Minimum priority applied. "}
                    </span>
                    The formula alone gives {p.calculatedScore} ({levelName(p.calculatedLevel)}). {adj.explanation}
                    {adj.kind === "critical_override" ? " The final score is set to the bottom of the Critical band." : ""}
                  </p>
                </div>
              ))}

              {p.provisional && p.range ? (
                <div className="flex gap-2.5 rounded-xl border border-medium/40 bg-medium-soft px-3.5 py-3 text-[13px] leading-relaxed text-medium-ink">
                  <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
                  <div className="min-w-0 flex-1">
                    <p>
                      <span className="font-semibold">Unknown deadline, so this score is provisional. </span>
                      {p.range.fixed
                        ? `Whatever deadline is eventually confirmed, the score stays at ${p.range.min} (${levelName(p.range.minLevel)}), because of the safeguard${p.range.rules.length > 1 ? "s" : ""} applied above.`
                        : "Once a deadline is confirmed, the final score would land somewhere in this range:"}
                    </p>
                    {p.range.fixed ? null : (
                      <dl className="mt-2 grid grid-cols-2 gap-2.5">
                        <div className="rounded-lg bg-surface/60 px-3 py-2">
                          <dt className="text-xs font-semibold">Floor (shown as the score)</dt>
                          <dd className="mt-0.5 text-[15px] font-semibold tabular-nums">
                            {p.range.min} <span className="text-[13px] font-medium">{levelName(p.range.minLevel)}</span>
                          </dd>
                          <dd className="text-xs opacity-80">Urgency counted as 1</dd>
                        </div>
                        <div className="rounded-lg bg-surface/60 px-3 py-2">
                          <dt className="text-xs font-semibold">Potential maximum</dt>
                          <dd className="mt-0.5 text-[15px] font-semibold tabular-nums">
                            {p.range.max} <span className="text-[13px] font-medium">{levelName(p.range.maxLevel)}</span>
                          </dd>
                          <dd className="text-xs opacity-80">If the deadline is within 7 days</dd>
                        </div>
                      </dl>
                    )}
                    {p.range.rules.length > 0 ? (
                      <p className="mt-2 text-xs">
                        {p.range.fixed ? "" : "Both figures are final scores and already include "}
                        {p.range.fixed ? "Applies: " : ""}
                        {p.range.rules
                          .map((r) => (r === "critical_override" ? "the confirmed Critical override" : "the confirmed-deprecation minimum of Medium"))
                          .join(" and ")}
                        {p.range.fixed ? "." : ". The bare formula would give "}
                        {p.range.fixed ? "" : `${p.range.unadjustedMin} to ${p.range.unadjustedMax}.`}
                      </p>
                    ) : null}
                  </div>
                </div>
              ) : null}

              {a.confidence === "Low" ? (
                <div className="flex gap-2.5 rounded-xl border border-medium/40 bg-medium-soft px-3.5 py-3 text-[13px] leading-relaxed text-medium-ink">
                  <CircleHelp className="mt-0.5 size-4 shrink-0" aria-hidden />
                  <p>
                    <span className="font-semibold">Low confidence. </span>
                    {a.confidenceWhy} Treat this priority as a starting point and verify the source.
                  </p>
                </div>
              ) : null}
            </div>

            {/* Breakdown */}
            <ul className="mt-4 space-y-2.5">
              <DimensionRow
                name="Impact"
                weight={WEIGHTS.impact}
                rating={`${p.impact} of 5`}
                ratingLabel={scaleLabel(IMPACT_SCALE, p.impact)}
                points={p.points.impact}
                maxPoints={45}
                why={a.impact.why}
              />
              <DimensionRow
                name="Urgency"
                weight={WEIGHTS.urgency}
                rating={uScore === null ? "Unknown" : `${uScore} of 5`}
                ratingLabel={uScore === null ? "(counted as 1)" : scaleLabel(URGENCY_SCALE, uScore)}
                points={p.points.urgency}
                maxPoints={30}
                why={urgencyWhy(change)}
              />
              <DimensionRow
                name="Exposure"
                tag="Estimated"
                weight={WEIGHTS.exposure}
                rating={`${p.exposure} of 5`}
                ratingLabel={scaleLabel(EXPOSURE_SCALE, p.exposure)}
                points={p.points.exposure}
                maxPoints={25}
                why={
                  <>
                    {a.exposure.why}{" "}
                    <span className="text-mute">
                      This is a generic estimate of potential breadth, not measured against any real integration.
                    </span>
                  </>
                }
              />
            </ul>

            {/* The working */}
            <div className="mt-3 rounded-xl border border-line px-3.5 py-3 text-[13px] leading-relaxed text-slate">
              <p className="font-semibold text-ink">The calculation</p>
              <p className="mt-1 tabular-nums">
                25 × (0.45 × {p.impact} + 0.30 × {uForFormula}
                {uScore === null ? "*" : ""} + 0.25 × {p.exposure} − 1) = {p.rawScore.toFixed(2)}, rounded to{" "}
                <span className="font-semibold text-ink">{p.calculatedScore}</span>
                {p.score !== p.calculatedScore ? (
                  <>
                    , then adjusted to <span className="font-semibold text-ink">{p.score}</span> (see above)
                  </>
                ) : null}
                .
              </p>
              {uScore === null ? <p className="mt-1 text-mute">* Urgency is unknown and counted as 1.</p> : null}
            </div>
          </Section>

          {/* ---------- 1. Verified facts ---------- */}
          <Section title="What the official sources say" tag={<VerifiedTag />}>
            <dl className="space-y-4">
              <Field label="What changed">{change.summary}</Field>
              <Field label="Affected">
                <ul className="mt-1 flex flex-wrap gap-1.5">
                  {change.affected.map((x) => (
                    <li key={x} className="rounded-md bg-wash px-2 py-1 text-[13px] font-medium text-slate">
                      {x}
                    </li>
                  ))}
                </ul>
              </Field>
              <Field label="Who is affected">{change.whoAffected ?? undefined}</Field>
            </dl>

            <dl className="mt-5 grid gap-x-6 gap-y-4 sm:grid-cols-2">
              <Field label="Announced">{change.announced ? formatDate(change.announced) : undefined}</Field>
              <Field label="Deprecation date">{change.deprecatedOn ? formatDate(change.deprecatedOn) : undefined}</Field>
              <Field label="Deadline">
                {change.deadline ? (
                  <>
                    <span className="whitespace-nowrap font-semibold text-ink">{formatDate(change.deadline)}</span>
                    {change.deadlineMeaning ? <span className="block text-[13px] text-mute">{change.deadlineMeaning}</span> : null}
                  </>
                ) : (
                  <span className="font-semibold text-medium-ink">Unknown deadline</span>
                )}
              </Field>
              <Field label="Time remaining">
                {days !== null && state !== "resolved" ? (
                  <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${urgencyClass(days)}`}>
                    {daysLabel(days)}
                  </span>
                ) : state === "resolved" ? (
                  "Resolved"
                ) : (
                  "Unknown"
                )}
              </Field>
              <Field label="Change status">
                <StatusBadge change={change} />
                <span className="block text-[13px] text-mute">{timelineMeta[state].description}</span>
              </Field>
              <Field label="Change type">{change.type}</Field>
            </dl>

            {change.deadline === null && change.deadlineNote ? (
              <p className="mt-4 rounded-xl border border-medium/40 bg-medium-soft px-3.5 py-3 text-[13px] leading-relaxed text-medium-ink">
                <span className="font-semibold">No deadline published. </span>
                {change.deadlineNote}
              </p>
            ) : null}

            {change.deadlineHistory.length > 0 ? (
              <div className="mt-4">
                <p className="text-[13px] font-semibold text-ink">Deadline history</p>
                <ul className="mt-1.5 space-y-1.5 text-[13px] text-slate">
                  {change.deadlineHistory.map((h) => (
                    <li key={h.deadline}>
                      <span className="whitespace-nowrap font-medium text-ink">{formatDate(h.deadline)}</span>: {h.note}
                    </li>
                  ))}
                  <li>
                    <span className="whitespace-nowrap font-medium text-ink">
                      {change.deadline ? formatDate(change.deadline) : "No deadline"}
                    </span>
                    : Current deadline.
                  </li>
                </ul>
              </div>
            ) : null}

            {change.milestones.length > 0 ? (
              <div className="mt-4">
                <p className="text-[13px] font-semibold text-ink">Other dates in the sources</p>
                <ul className="mt-1.5 space-y-1.5 text-[13px] text-slate">
                  {change.milestones.map((m) => (
                    <li key={m.date + m.label}>
                      <span className="whitespace-nowrap font-medium text-ink">{formatDate(m.date)}</span>: {m.label}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            <dl className="mt-5">
              <Field label="Migration path (from the vendor)">{change.migrationPath ?? undefined}</Field>
            </dl>
          </Section>

          {needsChecks ? (
            <Section title="Checks before acting" tag={<UnknownTag />}>
              <p className="mb-3 text-[13px] text-slate">
                A date alone does not tell you what is happening. These facts decide how worried to be, and only what
                the official sources say is filled in.
              </p>
              <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
                <Field label="Is the old API decommissioned?">
                  {change.lifecycle.state === "decommissioned"
                    ? "Yes, the vendor's page says so."
                    : change.daysToDeadline !== null && change.daysToDeadline < 0
                      ? "Not confirmed. The deadline has passed, but no official source confirming that the change took effect was found."
                      : "Not confirmed by an official source."}
                </Field>
                <Field label="Does it still work?">
                  {change.lifecycle.apiStillWorks === undefined
                    ? "Not confirmed by an official source."
                    : yesNoUnknown(change.lifecycle.apiStillWorks)}
                </Field>
                <Field label="Was the deadline moved?">
                  {change.deadlineHistory.length > 0 && change.deadline
                    ? `Yes, from ${formatDate(change.deadlineHistory[change.deadlineHistory.length - 1].deadline)} to ${formatDate(change.deadline)}. A moved deadline does not confirm that the old API was removed.`
                    : "No change recorded in the sources reviewed."}
                </Field>
                <Field label="Does it affect your integration?">
                  Unknown. This is a generic assessment, and no integration data is connected.
                </Field>
              </dl>
            </Section>
          ) : null}

          {/* ---------- 2. Our assessment ---------- */}
          <Section title="Our assessment of potential impact" tag={<AssessmentTag />}>
            <p className="mb-3 text-[13px] text-mute">
              This is analysis by Change Radar, based on the sources above. It is not a statement by the vendor and not a
              measured customer result.
            </p>
            <dl className="space-y-4">
              <Field label="Potential business impact">{change.impact}</Field>
              <Field label="Affected workflows (our mapping from the API's documented function)">
                <ul className="mt-1 flex flex-wrap gap-1.5">
                  {change.workflows.map((w) => (
                    <li key={w} className="rounded-md bg-wash px-2 py-1 text-[13px] font-medium text-slate">
                      {w}
                    </li>
                  ))}
                </ul>
              </Field>
              <Field label="Recommended action">{change.action}</Field>
              <Field label="Migration effort">
                {a.effort.score} of 5, {scaleLabel(EFFORT_SCALE, a.effort.score)}
                <span className="block text-[13px] text-mute">{a.effort.why}</span>
                <span className="mt-1 block text-xs font-semibold text-mute">
                  Effort is shown separately. It is not part of the priority score.
                </span>
              </Field>
              <Field label="Confidence in this assessment">
                <ConfidenceText confidence={a.confidence} />
                <span className="block text-[13px] text-mute">{a.confidenceWhy}</span>
              </Field>
            </dl>
          </Section>

          {/* ---------- 3. Unknown ---------- */}
          <Section title="What we could not verify" tag={<UnknownTag />}>
            <ul className="list-disc space-y-1.5 pl-5 text-[14px] leading-relaxed text-slate">
              {change.unknowns.map((u) => (
                <li key={u}>{u}</li>
              ))}
              <li>No customer operational data is connected, so no measured business results (such as revenue or failed orders) are shown for this change.</li>
            </ul>
          </Section>

          {/* ---------- 4. Sources ---------- */}
          <Section title="Sources and verification">
            <ul className="space-y-2.5">
              {change.sources.map((src, i) => (
                <li key={src.url} className="rounded-xl border border-line px-3.5 py-3">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-mute">
                    <span className="rounded-full bg-wash px-2 py-0.5 font-semibold text-slate">{KIND_LABEL[src.kind]}</span>
                    {i === 0 ? <span className="font-semibold text-ink-2">Primary source</span> : null}
                    <span>{src.publisher}</span>
                  </div>
                  {isHttps(src.url) ? (
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1.5 inline-flex items-start gap-1.5 break-words text-[14px] font-medium text-sonar-ink underline underline-offset-2"
                    >
                      <span>
                        {src.label}
                        <span className="sr-only"> (opens the official page in a new tab)</span>
                      </span>
                      <ExternalLink className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                    </a>
                  ) : (
                    <p className="mt-1.5 text-[14px] text-slate">{src.label}</p>
                  )}
                  <p className="mt-1 text-xs text-mute">{ACCESS_LABEL[src.access]}</p>
                </li>
              ))}
            </ul>
            <dl className="mt-4 grid gap-x-6 gap-y-4 sm:grid-cols-2">
              <Field label="Last verified">{formatDate(change.verifiedOn)}</Field>
              <Field label="Added to Change Radar">{formatDate(change.detected)}</Field>
              <div className="sm:col-span-2">
                <dt className="text-[13px] font-semibold text-ink">How it was verified</dt>
                <dd className="mt-0.5 text-[14px] leading-relaxed text-slate">{change.verificationNotes}</dd>
              </div>
            </dl>
          </Section>
        </div>
      </div>
    </div>
  );
}
