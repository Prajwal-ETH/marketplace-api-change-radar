"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Info, X } from "lucide-react";
import { DatasetProvider } from "@/lib/reference-date";
import { Header } from "./Header";
import { SidebarContent } from "./Sidebar";

export function AppShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <DatasetProvider>
    <div className="min-h-dvh">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-ink focus:px-3 focus:py-2 focus:text-canvas"
      >
        Skip to content
      </a>

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] lg:block">
        <SidebarContent />
      </aside>

      {/* Mobile drawer */}
      <div className={`fixed inset-0 z-40 lg:hidden ${open ? "" : "pointer-events-none"}`} inert={!open}>
        <div
          onClick={() => setOpen(false)}
          className={`absolute inset-0 bg-black/50 transition-opacity duration-200 ${open ? "opacity-100" : "opacity-0"}`}
        />
        <aside
          aria-label="Navigation"
          className={`absolute inset-y-0 left-0 w-[284px] max-w-[86vw] transition-transform duration-200 ${open ? "translate-x-0" : "-translate-x-full"}`}
        >
          <SidebarContent onNavigate={() => setOpen(false)} />
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close navigation"
            className="absolute right-3 top-3 grid size-9 place-items-center rounded-lg text-slate hover:bg-canvas"
          >
            <X className="size-5" aria-hidden />
          </button>
        </aside>
      </div>

      <div className="lg:pl-[248px]">
        <Header onMenu={() => setOpen(true)} />
        <main id="main" className="mx-auto max-w-[1440px] px-4 pb-16 pt-5 sm:px-6 lg:px-8">
          <div
            role="note"
            className="mb-6 flex items-start gap-2.5 rounded-xl border border-sonar/30 bg-sonar-soft px-4 py-2.5 text-[13px] text-sonar-ink"
          >
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
            <p>
              <span className="font-semibold">Source-verified changes.</span> Each record links to the vendor&rsquo;s
              official documentation. Priority scores are Change Radar&rsquo;s own assessment of potential impact. No
              customer business data is connected.
            </p>
          </div>
          {children}
        </main>
      </div>
    </div>
    </DatasetProvider>
  );
}
