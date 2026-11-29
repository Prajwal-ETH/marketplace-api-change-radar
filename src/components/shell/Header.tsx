"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, Menu, Search } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";

export function Header({ onMenu }: { onMenu: () => void }) {
  const router = useRouter();
  const [q, setQ] = useState("");

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-surface/85 backdrop-blur supports-[backdrop-filter]:bg-surface/75">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-3 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onMenu}
          aria-label="Open navigation"
          className="grid size-10 shrink-0 place-items-center rounded-xl border border-line text-ink-2 hover:bg-canvas lg:hidden"
        >
          <Menu className="size-5" aria-hidden />
        </button>

        <form role="search" onSubmit={(e) => {
            e.preventDefault();
            const term = q.trim();
            router.push(term ? `/change-explorer?q=${encodeURIComponent(term)}` : "/change-explorer");
          }} className="relative min-w-0 max-w-xl flex-1">
          <label htmlFor="global-search" className="sr-only">
            Search changes, endpoints and workflows
          </label>
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-mute"
            aria-hidden
          />
          <input
            id="global-search"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search changes"
            className="h-10 w-full rounded-xl border border-line bg-canvas pl-10 pr-3 text-[14px] text-ink placeholder:text-mute focus:border-sonar focus:bg-surface focus:outline-none focus:ring-4 focus:ring-sonar/15"
          />
        </form>

        <div className="ml-auto flex items-center gap-2">
          <span className="hidden items-center gap-1.5 rounded-full border border-demo-line bg-demo-soft px-2.5 py-1 text-xs font-semibold text-demo-ink sm:inline-flex">
            <span className="size-1.5 rounded-full bg-medium" aria-hidden />
            Demo data
          </span>
          <ThemeToggle />
          <button
            type="button"
            aria-label="Notifications"
            className="hidden size-10 place-items-center rounded-xl border border-line text-ink-2 hover:bg-canvas sm:grid"
          >
            <Bell className="size-[18px]" aria-hidden />
          </button>
          <span
            aria-hidden
            className="grid size-10 place-items-center rounded-full bg-ink text-xs font-semibold text-canvas"
          >
            PO
          </span>
        </div>
      </div>
    </header>
  );
}
