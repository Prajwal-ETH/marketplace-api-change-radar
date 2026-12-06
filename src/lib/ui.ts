import type { Marketplace } from "@/data/types";
import type { PriorityLevel } from "@/lib/scoring";

export const priorityMeta: Record<
  PriorityLevel,
  {
    label: string;
    range: string;
    meaning: string;
    pill: string;
    bar: string;
    cssVar: string;
    dot: number;
  }
> = {
  critical: {
    label: "Critical",
    range: "72 to 100",
    meaning: "Act now. Likely to cause serious disruption.",
    pill: "bg-critical-soft text-critical-ink",
    bar: "bg-critical",
    cssVar: "var(--color-critical)",
    dot: 8.5,
  },
  high: {
    label: "High",
    range: "55 to 71",
    meaning: "Schedule the work soon. A major workflow is at risk.",
    pill: "bg-high-soft text-high-ink",
    bar: "bg-high",
    cssVar: "var(--color-high)",
    dot: 7,
  },
  medium: {
    label: "Medium",
    range: "35 to 54",
    meaning: "Plan the work and keep monitoring.",
    pill: "bg-medium-soft text-medium-ink",
    bar: "bg-medium",
    cssVar: "var(--color-medium)",
    dot: 6,
  },
  low: {
    label: "Low",
    range: "0 to 34",
    meaning: "Monitor. Limited consequence.",
    pill: "bg-low-soft text-low-ink",
    bar: "bg-low",
    cssVar: "var(--color-low)",
    dot: 5,
  },
};

export const marketplaceMeta: Record<
  Marketplace,
  { name: string; short: string; letter: string; swatch: string; tint: string; cssVar: string }
> = {
  shopify: {
    name: "Shopify",
    short: "Shopify",
    letter: "S",
    swatch: "bg-shopify",
    tint: "bg-shopify/12 text-shopify",
    cssVar: "var(--color-shopify)",
  },
  amazon: {
    name: "Amazon SP-API",
    short: "Amazon",
    letter: "A",
    swatch: "bg-amazon",
    tint: "bg-amazon/14 text-amazon",
    cssVar: "var(--color-amazon)",
  },
  ebay: {
    name: "eBay",
    short: "eBay",
    letter: "e",
    swatch: "bg-ebay",
    tint: "bg-ebay/12 text-ebay",
    cssVar: "var(--color-ebay)",
  },
};

/** Urgency styling for "days left" — only the near term gets color. */
export function urgencyClass(days: number) {
  if (days <= 14) return "bg-critical-soft text-critical-ink";
  if (days <= 45) return "bg-high-soft text-high-ink";
  return "bg-wash text-slate";
}
