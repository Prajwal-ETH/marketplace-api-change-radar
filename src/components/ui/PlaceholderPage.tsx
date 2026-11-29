import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Card } from "@/components/ui/primitives";

export function PlaceholderPage({
  title,
  purpose,
  icon: Icon,
  coming,
  children,
}: {
  title: string;
  purpose: string;
  icon: LucideIcon;
  coming: { heading: string; text: string }[];
  children?: ReactNode;
}) {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">{title}</h1>
        <p className="mt-0.5 max-w-2xl text-[14px] text-slate">{purpose}</p>
      </div>

      <Card className="p-6 sm:p-8">
        <div className="flex items-start gap-4">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-sonar-soft text-sonar-ink">
            <Icon className="size-5" aria-hidden />
          </span>
          <div>
            <h2 className="text-[16px] font-semibold tracking-tight text-ink">This page is next on the build list</h2>
            <p className="mt-1 max-w-xl text-[14px] text-slate">
              The Overview is the first finished screen. Here is what {title} will do once verified data is connected.
            </p>
          </div>
        </div>
        <ul className="mt-6 grid gap-4 md:grid-cols-3">
          {coming.map((c) => (
            <li key={c.heading} className="rounded-xl border border-line bg-canvas p-4">
              <p className="text-[14px] font-semibold text-ink">{c.heading}</p>
              <p className="mt-1 text-[13px] leading-relaxed text-slate">{c.text}</p>
            </li>
          ))}
        </ul>
      </Card>

      {children}
    </div>
  );
}
