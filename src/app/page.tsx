import { AsOfLabel } from "@/components/dashboard/AsOfLabel";
import { KpiCards } from "@/components/dashboard/KpiCards";
import { RiskRadar } from "@/components/dashboard/RiskRadar";
import { UpcomingDeadlines } from "@/components/dashboard/UpcomingDeadlines";
import { PriorityOverview } from "@/components/dashboard/PriorityOverview";
import { TopPriorities } from "@/components/dashboard/TopPriorities";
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
        <AsOfLabel />
      </div>

      <KpiCards />

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <RiskRadar />
        <UpcomingDeadlines />
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-2">
        <PriorityOverview />
        <MarketplaceBreakdown />
      </div>

      <TopPriorities />

      <RecentChangesTable />
    </div>
  );
}
