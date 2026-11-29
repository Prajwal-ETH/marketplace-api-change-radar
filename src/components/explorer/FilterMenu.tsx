"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";

export type FilterOption<T extends string> = {
  value: T;
  label: string;
  count: number;
  swatch?: string;
};

export function FilterMenu<T extends string>({
  label,
  options,
  selected,
  onChange,
  alignRight = false,
}: {
  label: string;
  options: FilterOption<T>[];
  selected: T[];
  onChange: (next: T[]) => void;
  /** On small screens, open the menu towards the left so it stays on-screen */
  alignRight?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const toggle = (v: T) =>
    onChange(selected.includes(v) ? selected.filter((x) => x !== v) : [...selected, v]);

  return (
    <div ref={wrap} className="relative min-w-0">
      <button
        ref={button}
        type="button"
        aria-haspopup="true"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={`flex h-10 w-full items-center justify-between gap-2 rounded-xl border px-3 text-[14px] font-medium transition-colors sm:w-auto ${
          selected.length > 0
            ? "border-sonar/50 bg-sonar-soft text-sonar-ink"
            : "border-line bg-surface text-ink-2 hover:bg-canvas"
        }`}
      >
        <span className="truncate">{label}</span>
        {selected.length > 0 ? (
          <span className="grid min-w-5 place-items-center rounded-full bg-sonar-ink px-1.5 text-xs font-semibold text-canvas">
            {selected.length}
          </span>
        ) : null}
        <ChevronDown className="size-4 shrink-0 opacity-70" aria-hidden />
      </button>

      {open ? (
        <div
          role="group"
          aria-label={`${label} filter`}
          className={`absolute top-full z-30 mt-2 w-60 max-w-[calc(100vw-2rem)] rounded-xl border border-line bg-surface p-1.5 shadow-[0_12px_32px_rgba(0,0,0,0.18)] ${
            alignRight ? "right-0 sm:left-0 sm:right-auto" : "left-0"
          }`}
        >
          {options.map((o) => (
            <label
              key={o.value}
              className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-[14px] text-ink-2 hover:bg-wash"
            >
              <input
                type="checkbox"
                checked={selected.includes(o.value)}
                onChange={() => toggle(o.value)}
                className="size-4 shrink-0 accent-sonar"
              />
              {o.swatch ? <span className={`size-2 shrink-0 rounded-full ${o.swatch}`} aria-hidden /> : null}
              <span className="min-w-0 flex-1 truncate">{o.label}</span>
              <span className="text-xs text-mute" aria-label={`${o.count} records`}>
                {o.count}
              </span>
            </label>
          ))}
          {selected.length > 0 ? (
            <button
              type="button"
              onClick={() => onChange([])}
              className="mt-1 w-full rounded-lg border-t border-line px-2.5 py-2 text-left text-[13px] font-medium text-slate hover:bg-wash"
            >
              Clear {label.toLowerCase()}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
