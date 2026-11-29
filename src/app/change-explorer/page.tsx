import type { Metadata } from "next";
import { Suspense } from "react";
import { ExplorerRoute } from "@/components/explorer/ExplorerRoute";

export const metadata: Metadata = { title: "Change Explorer" };

function ExplorerFallback() {
  return (
    <div className="space-y-5" aria-hidden>
      <div className="h-[120px] rounded-2xl border border-line bg-surface" />
      <div className="h-[420px] rounded-2xl border border-line bg-surface" />
    </div>
  );
}

export default function Page() {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">Change Explorer</h1>
        <p className="mt-0.5 max-w-2xl text-[14px] text-slate">
          Search and filter every tracked API change, then open a record to see its impact, deadline and required
          action.
        </p>
      </div>
      <Suspense fallback={<ExplorerFallback />}>
        <ExplorerRoute />
      </Suspense>
    </div>
  );
}
