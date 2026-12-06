import type { Confidence, OverrideReason, PriorityResult, Scale } from "@/lib/scoring";

export type Marketplace = "shopify" | "amazon" | "ebay";

export type ChangeType =
  | "Deprecation"
  | "Removal"
  | "Breaking change"
  | "New requirement"
  | "Security change"
  | "Behavior change"
  | "Schema change"
  | "New capability";

/** Our own workflow state. "Closed" means a person has resolved it. Nothing is Closed until a team triages. */
export type Status = "Open" | "Closed";

/**
 * Where the change stands, as far as OFFICIAL sources say. A date passing never changes this.
 *  - scheduled: the vendor has published a schedule. This stays true after the date passes,
 *    until a source says what happened.
 *  - extended: the vendor has moved the deadline at least once.
 *  - in_effect: a source confirms the change is now in force.
 *  - decommissioned: a source confirms the API or capability has been removed.
 */
export type LifecycleState = "scheduled" | "extended" | "in_effect" | "decommissioned";

export type Lifecycle = {
  state: LifecycleState;
  /**
   * Whether an official source confirms the change actually took effect.
   * Omitted while the deadline is still ahead. After the deadline has passed it must be set:
   * true only with a vendor statement, false when the date has passed but no confirmation was found.
   */
  outcomeConfirmed?: boolean;
  /** Only set when an official source explicitly says whether the old API still works. */
  apiStillWorks?: boolean;
};

/** A scored dimension: the rating and the reason for it, so no score is unexplained. */
export type RatedDimension = { score: Scale; why: string };

/** OUR ASSESSMENT. Ratings and reasons are Change Radar's judgement, not vendor statements. */
export type Assessment = {
  impact: RatedDimension;
  /** Generic, estimated potential breadth. Not measured against any real integration. */
  exposure: RatedDimension;
  /** Migration effort. Separate attribute, never part of the priority formula. */
  effort: RatedDimension;
  confidence: Confidence;
  confidenceWhy: string;
  /** A person has confirmed that immediate action is required. */
  immediateAction?: boolean;
  /** Only applied when confirmed. */
  override?: { reason: OverrideReason; confirmed: boolean; explanation: string };
};

export type SourceKind = "announcement" | "schedule" | "migration-guide" | "documentation" | "release-notes";
/** How we checked the page: read in full, read as an official page excerpt, or linked but not opened. */
export type SourceAccess = "opened" | "excerpt" | "unopened";

export type Source = {
  label: string;
  /** Always an https link to the vendor's own documentation. */
  url: string;
  kind: SourceKind;
  publisher: string;
  access: SourceAccess;
};

export type DatedNote = { date: string; label: string };

/**
 * One real, source-backed change. Fields are grouped by how much we can stand behind them:
 *  - VERIFIED FACTS come from the official sources listed in `sources`.
 *  - OUR ASSESSMENT is analysis by Change Radar (`impact`, `action`, `workflows`, `assessment`).
 *  - UNKNOWN is everything in `unknowns`, plus any fact left null.
 * Priority is never stored. It is calculated by src/lib/scoring.ts.
 */
export type ChangeRecord = {
  id: string;
  marketplace: Marketplace;
  /** The API or service the change touches. */
  apiService: string;
  title: string;
  type: ChangeType;

  /* ---------- Verified facts (official sources) ---------- */
  /** What changed, in plain language, from the source. */
  summary: string;
  /** Endpoints, fields, methods or versions named by the source. */
  affected: string[];
  whoAffected: string | null;
  /** Date the vendor published the announcement. null = not found. */
  announced: string | null;
  /** Date the vendor lists as the deprecation date. null = not stated. */
  deprecatedOn: string | null;
  /** The date that drives urgency. null = no deadline published (never inferred). */
  deadline: string | null;
  /** What the deadline date means (removal, migration deadline, decommission...). */
  deadlineMeaning: string | null;
  /** Why the deadline is null, or other context about it. */
  deadlineNote: string | null;
  lifecycle: Lifecycle;
  /** Set when the vendor has confirmed a deprecation or scheduled removal. Drives the Medium-priority floor. */
  deprecation?: { confirmed: boolean; informationalOnly?: boolean };
  /** Earlier deadlines, oldest first, that the vendor has since moved. */
  deadlineHistory: { deadline: string; note: string }[];
  milestones: DatedNote[];
  migrationPath: string | null;

  /* ---------- Our assessment ---------- */
  /** Potential business impact, in plain language. Analysis, not a measured result. */
  impact: string;
  /** Recommended action, based on the vendor's guidance. */
  action: string;
  /** Our mapping of the API's documented function to an integration workflow. */
  workflows: string[];
  assessment: Assessment;

  /* ---------- Provenance ---------- */
  status: Status;
  /** Date this record was added to Change Radar. */
  detected: string;
  sources: Source[];
  /** Date a person last checked this record against its sources. */
  verifiedOn: string;
  verificationNotes: string;
  /** Things we could not verify, and why. */
  unknowns: string[];
};

/**
 * A record plus its calculated priority and every date-derived number, all worked out against ONE
 * explicit reference date (`asOf`). Nothing reads the clock here.
 */
export type Change = ChangeRecord & {
  priority: PriorityResult;
  /** The reference date these numbers were calculated for (YYYY-MM-DD). */
  asOf: string;
  /** Whole days from `asOf` to the deadline: negative = overdue. null = no deadline. */
  daysToDeadline: number | null;
  /** Date the vendor published (announced, else deprecation date). null = unknown. */
  publishedOn: string | null;
  /** Whole days from the vendor publication date to `asOf`. null = unknown. */
  daysSincePublished: number | null;
};

/** Integration workflows used to group changes. This is our own taxonomy. */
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
  "Storefront & checkout",
  "Notifications & events",
] as const;
