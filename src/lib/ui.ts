import type { Marketplace, Severity, Status } from "@/data/demo";

export const severityMeta: Record<
  Severity,
  { label: string; meaning: string; pill: string; bar: string; cssVar: string; dot: number }
> = {
  critical: {
    label: "Critical",
    meaning: "Breaks an integration at the deadline",
    pill: "bg-critical-soft text-critical-ink",
    bar: "bg-critical",
    cssVar: "var(--color-critical)",
    dot: 8.5,
  },
  high: {
    label: "High",
    meaning: "Needs planned engineering work",
    pill: "bg-high-soft text-high-ink",
    bar: "bg-high",
    cssVar: "var(--color-high)",
    dot: 7,
  },
  medium: {
    label: "Medium",
    meaning: "Degrades behavior; test and monitor",
    pill: "bg-medium-soft text-medium-ink",
    bar: "bg-medium",
    cssVar: "var(--color-medium)",
    dot: 6,
  },
  low: {
    label: "Low",
    meaning: "Informational or optional",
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

export const statusMeta: Record<Status, { dot: string; text: string }> = {
  New: { dot: "bg-sonar", text: "text-ink" },
  "In review": { dot: "bg-medium", text: "text-ink" },
  Planned: { dot: "bg-slate", text: "text-ink" },
  Closed: { dot: "bg-line-strong", text: "text-mute" },
};

/** Urgency styling for "days left" — only the near term gets color. */
export function urgencyClass(days: number) {
  if (days <= 14) return "bg-critical-soft text-critical-ink";
  if (days <= 45) return "bg-high-soft text-high-ink";
  return "bg-wash text-slate";
}
