import type { Metadata } from "next";
import { CalendarRange } from "lucide-react";
import { PlaceholderPage } from "@/components/ui/PlaceholderPage";

export const metadata: Metadata = { title: "Timeline" };

export default function Page() {
  return (
    <PlaceholderPage
      title="Timeline"
      icon={CalendarRange}
      purpose="See deadlines and rollouts across all three marketplaces on one calendar."
      coming={[
        { heading: "Deadline calendar", text: "Every sunset, enforcement and rollout date on a single time axis." },
        { heading: "Crunch detection", text: "Spot weeks where several marketplaces need engineering work at once." },
        { heading: "Planning view", text: "Group by quarter to line changes up with release plans." },
      ]}
    />
  );
}
