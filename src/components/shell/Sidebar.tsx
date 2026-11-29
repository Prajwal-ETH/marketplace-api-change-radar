"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Info } from "lucide-react";
import { BrandMark } from "@/components/ui/BrandMark";
import { navItems } from "@/lib/nav";
import { marketplaceMeta } from "@/lib/ui";
import { MARKETPLACES } from "@/lib/insights";

export function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <div className="flex h-full flex-col border-r border-line bg-surface">
      <div className="flex h-16 items-center gap-3 px-5">
        <BrandMark />
        <div className="leading-tight">
          <p className="text-[15px] font-semibold tracking-tight text-ink">Change Radar</p>
          <p className="text-xs text-mute">Marketplace API intelligence</p>
        </div>
      </div>

      <nav aria-label="Primary" className="mt-2 px-3">
        <ul className="space-y-0.5">
          {navItems.map(({ href, label, icon: Icon }) => {
            const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={`group relative flex items-center gap-3 rounded-[10px] px-3 py-2 text-[14px] transition-colors ${
                    active
                      ? "bg-wash font-semibold text-ink"
                      : "font-medium text-slate hover:bg-canvas hover:text-ink"
                  }`}
                >
                  {active ? (
                    <span className="absolute inset-y-2 left-0 w-[3px] rounded-r-full bg-sonar" aria-hidden />
                  ) : null}
                  <Icon
                    className={`size-[18px] ${active ? "text-sonar-ink" : "text-mute group-hover:text-slate"}`}
                    aria-hidden
                  />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="mt-8 px-5">
        <p className="text-[13px] font-semibold text-ink">Tracked marketplaces</p>
        <ul className="mt-2 space-y-1.5">
          {MARKETPLACES.map((m) => (
            <li key={m} className="flex items-center gap-2 text-[13px] text-slate">
              <span className={`size-2 rounded-[3px] ${marketplaceMeta[m].swatch}`} aria-hidden />
              {marketplaceMeta[m].name}
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-auto p-4">
        <div className="rounded-xl border border-demo-line bg-demo-soft p-3.5">
          <p className="flex items-center gap-1.5 text-[13px] font-semibold text-demo-ink">
            <Info className="size-4" aria-hidden />
            Demo dataset
          </p>
          <p className="mt-1 text-xs leading-relaxed text-demo-ink/85">
            Illustrative records for interface design. Verified, sourced records arrive in a later phase.
          </p>
        </div>
      </div>
    </div>
  );
}
