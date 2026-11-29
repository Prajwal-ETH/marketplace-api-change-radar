import { changes } from "@/data/demo";
import { openChanges } from "@/lib/insights";
import { KpiCards } from "@/components/dashboard/KpiCards";
import { RiskRadar } from "@/components/dashboard/RiskRadar";
import { UpcomingDeadlines } from "@/components/dashboard/UpcomingDeadlines";
import { RiskOverview } from "@/components/dashboard/RiskOverview";
import { MarketplaceBreakdown } from "@/components/dashboard/MarketplaceBreakdown";
import { RecentChangesTable } from "@/components/dashboard/RecentChangesTable";

export default function OverviewPage() {
  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">Overview</h1>
          <p className="mt-0.5 text-[14px] text-slate">
            Which API changes put your integrations at risk, and what to do first.
          </p>
        </div>
        <p className="text-[13px] text-mute">Demo snapshot as of 29 Nov 2026</p>
      </div>

      <KpiCards />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <RiskRadar changes={openChanges} />
        <UpcomingDeadlines />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <RiskOverview />
        <MarketplaceBreakdown />
      </div>

      <RecentChangesTable changes={changes} />
    </div>
  );
}
