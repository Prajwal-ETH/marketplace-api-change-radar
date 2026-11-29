import type { Metadata } from "next";
import { Waypoints } from "lucide-react";
import { PlaceholderPage } from "@/components/ui/PlaceholderPage";

export const metadata: Metadata = { title: "Impact Analysis" };

export default function Page() {
  return (
    <PlaceholderPage
      title="Impact Analysis"
      icon={Waypoints}
      purpose="Translate technical API changes into business impact on your integration workflows."
      coming={[
        { heading: "Workflow map", text: "See which workflows, such as orders, inventory or returns, each change touches." },
        { heading: "Business impact", text: "Plain-language effect on revenue, fulfillment and finance operations." },
        { heading: "Action plan", text: "Required actions and migration guidance, ordered by risk and deadline." },
      ]}
    />
  );
}
