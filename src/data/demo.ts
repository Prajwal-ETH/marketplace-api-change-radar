/**
 * ⚠️ DEMO DATA — FOR UI DEVELOPMENT ONLY ⚠️
 *
 * Every record in this file is invented to exercise the interface.
 * None of it is a real, verified API announcement from Shopify, Amazon or eBay.
 * IDs are prefixed "DEMO-" on purpose. This whole file will be replaced by
 * verified records (with source links) in a later phase.
 */

export type Marketplace = "shopify" | "amazon" | "ebay";
export type Severity = "critical" | "high" | "medium" | "low";
export type ChangeType =
  | "Breaking change"
  | "Deprecation"
  | "Behavior change"
  | "New capability";
export type Status = "New" | "In review" | "Planned" | "Closed";

export type Change = {
  id: string;
  marketplace: Marketplace;
  title: string;
  /** Plain-language business impact; doubles as the record description. */
  impact: string;
  /** Recommended action. */
  action: string;
  type: ChangeType;
  /** Criticality / risk level. */
  severity: Severity;
  /** ISO date (YYYY-MM-DD) or null when there is no deadline */
  deadline: string | null;
  workflows: string[];
  status: Status;
  /** Date the change was detected by Change Radar (not the vendor's announcement date). */
  detected: string;
  /** Functional area of the API the change touches (generic demo labels). */
  apiArea?: string;

  /* ------------------------------------------------------------------
   * DATA-MODEL GAPS (optional on purpose; EMPTY in the demo dataset).
   * The Explorer search, sorting and detail drawer already read these, and
   * show "Not recorded" while they are missing. Verified records should fill:
   * ---------------------------------------------------------------- */
  /** Name of the API or service (e.g. the specific vendor API). */
  apiService?: string;
  /** Date the vendor announced the change (ISO). Sorting falls back to `detected`. */
  announced?: string;
  /** Who is affected (seller types, apps, regions). */
  whoAffected?: string;
  /** What breaks, and how, if the change is not handled. */
  failureMode?: string;
  /** Estimated engineering effort, free text (e.g. "2-3 dev days"). */
  effort?: string;
  /** Numeric risk score, 0-100. */
  riskScore?: number;
  /** Explanation of how the risk score / level was reached. */
  riskBreakdown?: string;
  /** Step-by-step migration guidance. */
  migrationPath?: string;
  /** Link to the original vendor announcement (https only). */
  sourceUrl?: string;
  /** Date a person last verified this record against the source (ISO). */
  verifiedOn?: string;
  /** Confidence in the record. */
  confidence?: "High" | "Medium" | "Low";
};

/** Fixed reference date so the demo renders identically everywhere. */
export const DEMO_AS_OF = "2026-11-29";

export const ALL_WORKFLOWS = [
  "Order sync",
  "Inventory sync",
  "Product listings",
  "Fulfillment & tracking",
  "Returns & refunds",
  "Pricing updates",
  "Payments & payouts",
  "Customer data",
  "Authentication",
] as const;

export const changes: Change[] = [
  // ---------- Shopify ----------
  {
    id: "DEMO-101",
    apiArea: "Order webhooks",
    marketplace: "shopify",
    title: "Legacy order fields removed from webhook payloads",
    impact:
      "Order ingestion that reads the removed fields will fail or import incomplete orders.",
    action: "Update order parsers to the new payload shape and replay test webhooks.",
    type: "Breaking change",
    severity: "critical",
    deadline: "2026-12-19",
    workflows: ["Order sync", "Fulfillment & tracking"],
    status: "New",
    detected: "2026-11-26",
  },
  {
    id: "DEMO-102",
    apiArea: "Catalog",
    marketplace: "shopify",
    title: "Higher variant limit for catalog writes",
    impact: "Large catalogs can be published in fewer calls; no action required.",
    action: "Optional: simplify batching logic.",
    type: "New capability",
    severity: "low",
    deadline: null,
    workflows: ["Product listings"],
    status: "Closed",
    detected: "2026-11-03",
  },
  {
    id: "DEMO-103",
    apiArea: "Inventory",
    marketplace: "shopify",
    title: "Inventory updates move to a location-scoped model",
    impact:
      "Stock sync that ignores locations will overwrite the wrong counts for multi-warehouse merchants.",
    action: "Map each warehouse to a location and send location-specific updates.",
    type: "Deprecation",
    severity: "high",
    deadline: "2027-02-12",
    workflows: ["Inventory sync"],
    status: "In review",
    detected: "2026-11-18",
  },
  {
    id: "DEMO-104",
    apiArea: "Product exports",
    marketplace: "shopify",
    title: "Stricter rate limits on bulk product exports",
    impact: "Nightly catalog exports may be throttled and finish late.",
    action: "Add backoff and spread exports across the day.",
    type: "Behavior change",
    severity: "medium",
    deadline: "2027-01-15",
    workflows: ["Product listings"],
    status: "Planned",
    detected: "2026-11-10",
  },
  {
    id: "DEMO-105",
    apiArea: "Customer data",
    marketplace: "shopify",
    title: "Customer data access requires a new permission scope",
    impact:
      "Apps without the new scope lose access to customer details used for invoicing and support.",
    action: "Request the new scope and re-authorize installed stores.",
    type: "Breaking change",
    severity: "high",
    deadline: "2027-03-31",
    workflows: ["Customer data", "Order sync"],
    status: "New",
    detected: "2026-11-20",
  },
  {
    id: "DEMO-106",
    apiArea: "Refunds",
    marketplace: "shopify",
    title: "Refund responses include an itemised tax breakdown",
    impact: "Finance reconciliation can use line-level tax; existing fields are unchanged.",
    action: "Optional: use the new fields in refund reports.",
    type: "New capability",
    severity: "low",
    deadline: null,
    workflows: ["Returns & refunds"],
    status: "Closed",
    detected: "2026-10-30",
  },

  // ---------- Amazon SP-API ----------
  {
    id: "DEMO-201",
    apiArea: "Listings",
    marketplace: "amazon",
    title: "Listing submissions require a new attribute set",
    impact:
      "Listings missing the new attributes will be rejected, blocking new products and edits.",
    action: "Extend the product data model and validate payloads before submission.",
    type: "Breaking change",
    severity: "critical",
    deadline: "2026-12-08",
    workflows: ["Product listings"],
    status: "New",
    detected: "2026-11-27",
  },
  {
    id: "DEMO-202",
    apiArea: "Reports",
    marketplace: "amazon",
    title: "Report endpoints consolidated; older versions retired",
    impact:
      "Settlement and order reports pulled from retired versions stop returning data.",
    action: "Migrate report jobs to the consolidated endpoints and re-test parsers.",
    type: "Deprecation",
    severity: "high",
    deadline: "2027-01-31",
    workflows: ["Payments & payouts", "Order sync"],
    status: "In review",
    detected: "2026-11-22",
  },
  {
    id: "DEMO-203",
    apiArea: "Order notifications",
    marketplace: "amazon",
    title: "Order polling replaced by event notifications",
    impact:
      "Polling still works but is rate-limited harder; order latency grows for busy sellers.",
    action: "Subscribe to notifications and keep polling only as a fallback.",
    type: "Behavior change",
    severity: "medium",
    deadline: "2027-04-30",
    workflows: ["Order sync", "Fulfillment & tracking"],
    status: "Planned",
    detected: "2026-11-09",
  },
  {
    id: "DEMO-204",
    apiArea: "Buyer data access",
    marketplace: "amazon",
    title: "Restricted data token required for buyer details",
    impact:
      "Shipping label and invoice flows that read buyer details will return empty fields.",
    action: "Request restricted tokens for buyer data calls and cache them safely.",
    type: "Breaking change",
    severity: "high",
    deadline: "2026-12-31",
    workflows: ["Customer data", "Fulfillment & tracking"],
    status: "New",
    detected: "2026-11-24",
  },
  {
    id: "DEMO-205",
    apiArea: "Pricing feeds",
    marketplace: "amazon",
    title: "Pricing feed throttling tightened",
    impact: "Large repricing runs may be delayed, risking stale prices during promotions.",
    action: "Batch price changes and prioritise fast-moving SKUs.",
    type: "Behavior change",
    severity: "medium",
    deadline: "2027-02-28",
    workflows: ["Pricing updates"],
    status: "Planned",
    detected: "2026-11-05",
  },
  {
    id: "DEMO-206",
    apiArea: "Inventory availability",
    marketplace: "amazon",
    title: "New inventory availability endpoint (beta)",
    impact: "Offers fresher stock visibility; adoption is optional.",
    action: "Evaluate for near-real-time stock checks.",
    type: "New capability",
    severity: "low",
    deadline: null,
    workflows: ["Inventory sync"],
    status: "Closed",
    detected: "2026-10-27",
  },

  // ---------- eBay ----------
  {
    id: "DEMO-301",
    apiArea: "Listings",
    marketplace: "ebay",
    title: "Legacy listing calls scheduled for retirement",
    impact:
      "Listing tools built on the legacy calls stop publishing and revising items.",
    action: "Move listing create and revise flows to the newer inventory-based calls.",
    type: "Deprecation",
    severity: "critical",
    deadline: "2027-01-10",
    workflows: ["Product listings", "Inventory sync"],
    status: "In review",
    detected: "2026-11-17",
  },
  {
    id: "DEMO-302",
    apiArea: "Authentication",
    marketplace: "ebay",
    title: "User token lifetime shortened",
    impact: "Seller connections expire sooner and need more frequent refresh.",
    action: "Refresh tokens proactively and alert sellers when re-consent is needed.",
    type: "Behavior change",
    severity: "medium",
    deadline: "2026-12-22",
    workflows: ["Authentication"],
    status: "New",
    detected: "2026-11-28",
  },
  {
    id: "DEMO-303",
    apiArea: "Returns",
    marketplace: "ebay",
    title: "Return handling adds mandatory reason codes",
    impact: "Return actions without a reason code will be rejected.",
    action: "Add reason-code mapping to the returns workflow and the agent UI.",
    type: "Breaking change",
    severity: "high",
    deadline: "2027-03-15",
    workflows: ["Returns & refunds"],
    status: "In review",
    detected: "2026-11-12",
  },
  {
    id: "DEMO-304",
    apiArea: "Payout reports",
    marketplace: "ebay",
    title: "Payout report fields renamed",
    impact: "Finance exports with old column names break reconciliation scripts.",
    action: "Update field mappings in payout imports.",
    type: "Behavior change",
    severity: "medium",
    deadline: "2027-02-05",
    workflows: ["Payments & payouts"],
    status: "Planned",
    detected: "2026-11-14",
  },
  {
    id: "DEMO-305",
    apiArea: "Bulk inventory",
    marketplace: "ebay",
    title: "Higher limit for bulk inventory updates",
    impact: "Fewer requests needed for large stock updates; no action required.",
    action: "Optional: raise batch size.",
    type: "New capability",
    severity: "low",
    deadline: null,
    workflows: ["Inventory sync"],
    status: "Closed",
    detected: "2026-10-22",
  },
  {
    id: "DEMO-306",
    apiArea: "Notifications",
    marketplace: "ebay",
    title: "Notification signature verification updated",
    impact:
      "Webhook receivers using the old verification will reject genuine order events.",
    action: "Switch to the new signature verification and rotate keys.",
    type: "Breaking change",
    severity: "high",
    deadline: "2026-12-15",
    workflows: ["Order sync", "Authentication"],
    status: "New",
    detected: "2026-11-25",
  },
];
