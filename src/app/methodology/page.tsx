import type { Metadata } from "next";
import { BookOpenText } from "lucide-react";
import { PlaceholderPage } from "@/components/ui/PlaceholderPage";
import { Card, CardHeader, SeverityBadge } from "@/components/ui/primitives";
import { SEVERITIES } from "@/lib/insights";
import { severityMeta } from "@/lib/ui";

export const metadata: Metadata = { title: "Methodology" };

export default function Page() {
  return (
    <PlaceholderPage
      title="Methodology"
      icon={BookOpenText}
      purpose="How changes are sourced, classified and scored, so every rating can be checked."
      coming={[
        { heading: "Sources", text: "Which official changelogs and notices are monitored, and how often." },
        { heading: "Verification", text: "Every record links to its original announcement before it is published." },
        { heading: "Scoring rules", text: "The full criteria behind severity, deadlines and workflow mapping." },
      ]}
    >
      <Card label="Severity scale (draft)">
        <CardHeader title="Severity scale (draft)" description="The working definitions the dashboard already uses." />
        <ul className="divide-y divide-line px-5 py-2">
          {SEVERITIES.map((s) => (
            <li key={s} className="flex items-center gap-4 py-3">
              <span className="w-24 shrink-0"><SeverityBadge severity={s} /></span>
              <p className="text-[14px] text-slate">{severityMeta[s].meaning}</p>
            </li>
          ))}
        </ul>
      </Card>
    </PlaceholderPage>
  );
}
