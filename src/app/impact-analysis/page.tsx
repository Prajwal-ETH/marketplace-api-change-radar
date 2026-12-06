import type { Metadata } from "next";
import { ImpactAnalysis } from "@/components/impact/ImpactAnalysis";

export const metadata: Metadata = { title: "Impact Analysis" };

export default function Page() {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">Impact Analysis</h1>
        <p className="mt-0.5 max-w-2xl text-[14px] text-slate">
          What open changes could mean for your integration workflows, based on the scoring dimensions.
        </p>
      </div>
      <ImpactAnalysis />
    </div>
  );
}
