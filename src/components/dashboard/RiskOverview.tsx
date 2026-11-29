import { CHANGE_TYPES, countByType, openChanges, SEVERITIES, countSeverity } from "@/lib/insights";
import { severityMeta } from "@/lib/ui";
import { Card, CardHeader, SeverityBar } from "@/components/ui/primitives";

export function RiskOverview() {
  const sev = countSeverity(openChanges);
  const total = openChanges.length;
  const byType = countByType(openChanges);
  const maxType = Math.max(...byType.map((t) => t.count), 1);

  return (
    <Card label="API change risk overview">
      <CardHeader title="API change risk overview" description={`${total} open changes by severity and type.`} />

      <div className="px-5 pt-5">
        <SeverityBar counts={sev} height="h-3" />
        <ul className="mt-4 divide-y divide-line">
          {SEVERITIES.map((s) => (
            <li key={s} className="flex items-center gap-3 py-2.5">
              <span className={`size-2.5 rounded-full ${severityMeta[s].bar}`} aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="text-[13.5px] font-semibold text-ink">{severityMeta[s].label}</p>
                <p className="text-xs text-mute">{severityMeta[s].meaning}</p>
              </div>
              <p className="text-[15px] font-semibold text-ink">{sev[s]}</p>
              <p className="w-10 text-right text-[13px] text-mute">{Math.round((sev[s] / total) * 100)}%</p>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-2 border-t border-line px-5 pb-5 pt-4">
        <h3 className="text-[13px] font-semibold text-ink">By change type</h3>
        <ul className="mt-3 space-y-2.5">
          {CHANGE_TYPES.map((t) => {
            const count = byType.find((x) => x.type === t)?.count ?? 0;
            return (
              <li key={t} className="grid grid-cols-[8.5rem_1fr_1.5rem] items-center gap-3 text-[13px]">
                <span className="text-slate">{t}</span>
                <span className="h-1.5 rounded-full bg-wash">
                  <span
                    className="block h-full rounded-full bg-sonar"
                    style={{ width: `${(count / maxType) * 100}%` }}
                  />
                </span>
                <span className="text-right font-semibold text-ink">{count}</span>
              </li>
            );
          })}
        </ul>
      </div>
    </Card>
  );
}
