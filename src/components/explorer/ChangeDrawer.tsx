"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { ChevronDown, ChevronUp, ExternalLink, X } from "lucide-react";
import type { Change } from "@/data/demo";
import { daysFromAsOf, daysLabel, formatDate } from "@/lib/format";
import { urgencyClass } from "@/lib/ui";
import { MarketplaceChip, SeverityBadge, StatusBadge } from "@/components/ui/primitives";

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

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-line px-5 py-5 sm:px-6">
      <h3 className="mb-3 text-[13px] font-semibold text-mute">{title}</h3>
      {children}
    </section>
  );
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

  const days = change.deadline ? daysFromAsOf(change.deadline) : null;
  const safeUrl = change.sourceUrl && /^https:\/\//i.test(change.sourceUrl) ? change.sourceUrl : null;

  return (
    <div className="fixed inset-0 z-50">
      <div onClick={onClose} className="drawer-overlay absolute inset-0 bg-black/50" aria-hidden />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-title"
        className="drawer-panel absolute inset-y-0 right-0 flex w-full flex-col bg-surface shadow-[-12px_0_40px_rgba(0,0,0,0.25)] sm:w-[560px] sm:border-l sm:border-line"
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
              <SeverityBadge severity={change.severity} />
              <MarketplaceChip marketplace={change.marketplace} />
              <StatusBadge status={change.status} />
            </div>
            <h2 id="drawer-title" className="mt-3 text-[20px] font-semibold leading-snug tracking-tight text-ink">
              {change.title}
            </h2>
            <p className="mt-1 text-[13px] text-mute">
              {change.id}
              {change.apiArea ? `, ${change.apiArea}` : ""}
            </p>
          </div>

          {/* Key facts */}
          <Section title="Key facts">
            <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
              <Field label="Deadline">
                {change.deadline ? (
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="whitespace-nowrap">{formatDate(change.deadline)}</span>
                    {days !== null && change.status !== "Closed" ? (
                      <span
                        className={`whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${urgencyClass(days)}`}
                      >
                        {daysLabel(days)}
                      </span>
                    ) : null}
                  </span>
                ) : (
                  "No deadline set"
                )}
              </Field>
              <Field label="Announcement date">{change.announced ? formatDate(change.announced) : undefined}</Field>
              <Field label="Detected by Change Radar">{formatDate(change.detected)}</Field>
              <Field label="Change type">{change.type}</Field>
              <Field label="Criticality">
                <SeverityBadge severity={change.severity} />
              </Field>
              <Field label="Risk score">{change.riskScore !== undefined ? `${change.riskScore} / 100` : undefined}</Field>
              <Field label="Estimated effort">{change.effort}</Field>
              <Field label="API or service">{change.apiService}</Field>
              <Field label="API area">{change.apiArea}</Field>
            </dl>
          </Section>

          <Section title="What changed and why it matters">
            <dl className="space-y-4">
              <Field label="Description">{change.impact}</Field>
              <Field label="Who is affected">{change.whoAffected}</Field>
              <Field label="Failure mode">{change.failureMode}</Field>
            </dl>
          </Section>

          <Section title="Affected workflows">
            <ul className="flex flex-wrap gap-1.5">
              {change.workflows.map((w) => (
                <li key={w} className="rounded-md bg-wash px-2 py-1 text-[13px] font-medium text-slate">
                  {w}
                </li>
              ))}
            </ul>
          </Section>

          <Section title="What to do">
            <dl className="space-y-4">
              <Field label="Recommended action">{change.action}</Field>
              <Field label="Migration path">{change.migrationPath}</Field>
            </dl>
          </Section>

          <Section title="Risk assessment">
            <dl>
              <Field label="Risk breakdown">{change.riskBreakdown}</Field>
            </dl>
          </Section>

          <Section title="Source and verification">
            <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <dt className="text-[13px] font-semibold text-ink">Source URL</dt>
                <dd className="mt-0.5 break-all text-[14px] text-slate">
                  {safeUrl ? (
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-medium text-sonar-ink underline underline-offset-2"
                    >
                      {safeUrl}
                      <ExternalLink className="size-3.5 shrink-0" aria-hidden />
                    </a>
                  ) : (
                    <NotRecorded />
                  )}
                </dd>
              </div>
              <Field label="Last verified">{change.verifiedOn ? formatDate(change.verifiedOn) : undefined}</Field>
              <Field label="Confidence">{change.confidence}</Field>
            </dl>
            <p className="mt-4 rounded-lg border border-demo-line bg-demo-soft px-3 py-2 text-[13px] text-demo-ink">
              <span className="font-semibold">Demo record.</span> Fields marked “Not recorded” are not in the demo
              dataset yet. Verified records will include a source link and verification date.
            </p>
          </Section>
        </div>
      </div>
    </div>
  );
}
