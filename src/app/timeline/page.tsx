import type { Metadata } from "next";
import { TimelineView } from "@/components/timeline/TimelineView";

export const metadata: Metadata = { title: "Timeline" };

export default function Page() {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">Timeline</h1>
        <p className="mt-0.5 max-w-2xl text-[14px] text-slate">
          Every change by the deadline its vendor published. Overdue, decommissioned, due-soon, resolved and
          unknown-deadline changes are kept apart, and no date is ever assumed.
        </p>
      </div>
      <TimelineView />
    </div>
  );
}
