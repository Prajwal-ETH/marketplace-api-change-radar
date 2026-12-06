/**
 * Risk scoring: the single source of truth for priority across the whole app.
 *
 * Pure and dependency-free on purpose (no imports), so it can be unit-tested
 * on its own and used by every page without duplicating any logic.
 *
 *   Priority Score = 25 x (0.45 x Impact + 0.30 x Urgency + 0.25 x Exposure - 1)
 *
 * Migration effort is NOT an input. It is a separate attribute.
 */

export type Scale = 1 | 2 | 3 | 4 | 5;
export type PriorityLevel = "critical" | "high" | "medium" | "low";
export type Confidence = "High" | "Medium" | "Low";

export const WEIGHTS = { impact: 0.45, urgency: 0.3, exposure: 0.25 } as const;

/** Lowest final score for each band. Bands: Critical 72-100, High 55-71, Medium 35-54, Low 0-34. */
export const BAND_MIN: Record<PriorityLevel, number> = { critical: 72, high: 55, medium: 35, low: 0 };
export const BAND_RANGE: Record<PriorityLevel, [number, number]> = {
  critical: [72, 100],
  high: [55, 71],
  medium: [35, 54],
  low: [0, 34],
};
export const LEVEL_ORDER: PriorityLevel[] = ["critical", "high", "medium", "low"];

/* ---------- Plain-language scales (also rendered on the Methodology page) ---------- */

export const IMPACT_SCALE: { score: Scale; label: string; meaning: string }[] = [
  { score: 1, label: "Minimal", meaning: "Negligible effect." },
  { score: 2, label: "Low", meaning: "Minor inconvenience or limited functionality impact." },
  { score: 3, label: "Moderate", meaning: "Noticeable disruption to a workflow." },
  { score: 4, label: "High", meaning: "Major workflow disruption; substantial operational or customer impact." },
  {
    score: 5,
    label: "Critical",
    meaning: "Severe business disruption, data integrity failure, security risk, or critical functionality failure.",
  },
];

export const URGENCY_SCALE: { score: Scale; label: string; meaning: string }[] = [
  { score: 1, label: "Distant", meaning: "More than 180 days remaining." },
  { score: 2, label: "Later", meaning: "91 to 180 days remaining." },
  { score: 3, label: "Approaching", meaning: "31 to 90 days remaining." },
  { score: 4, label: "Soon", meaning: "8 to 30 days remaining." },
  { score: 5, label: "Immediate", meaning: "0 to 7 days remaining (or overdue), or confirmed immediate action required." },
];

export const EXPOSURE_SCALE: { score: Scale; label: string; meaning: string }[] = [
  { score: 1, label: "Isolated", meaning: "An isolated feature or optional functionality." },
  { score: 2, label: "Narrow", meaning: "One narrow integration or workflow." },
  { score: 3, label: "Moderate", meaning: "Multiple workflows within one business function." },
  { score: 4, label: "Broad", meaning: "Multiple integrations or business functions." },
  { score: 5, label: "Platform-wide", meaning: "A shared dependency or platform-wide impact." },
];

export const EFFORT_SCALE: { score: Scale; label: string; meaning: string }[] = [
  { score: 1, label: "Minor", meaning: "Configuration or minor adjustment." },
  { score: 2, label: "Small", meaning: "Small code change with limited testing." },
  { score: 3, label: "Moderate", meaning: "Moderate change affecting one workflow." },
  { score: 4, label: "Significant", meaning: "Significant change affecting multiple components." },
  { score: 5, label: "Major", meaning: "Major migration or architectural change." },
];

export const scaleLabel = (scale: { score: Scale; label: string }[], score: number) =>
  scale.find((s) => s.score === score)?.label ?? "Unknown";

/* ---------- Inputs and results ---------- */

export type OverrideReason =
  | "security_threat"
  | "major_outage"
  | "data_loss"
  | "process_failure"
  | "decommission_no_alternative";

export const OVERRIDE_REASON_LABEL: Record<OverrideReason, string> = {
  security_threat: "Confirmed critical security threat",
  major_outage: "Confirmed major outage",
  data_loss: "Confirmed severe data loss or corruption",
  process_failure: "Confirmed critical business-process failure",
  decommission_no_alternative: "Critical decommissioning with no viable alternative",
};

export type ScoringInput = {
  impact: Scale;
  exposure: Scale;
  /** ISO date (YYYY-MM-DD). null = no deadline in the source data. */
  deadline: string | null;
  /** Reference date for "days remaining". */
  asOf: string;
  /** Change is resolved: urgency no longer applies. */
  resolved?: boolean;
  /** A person has confirmed that immediate action is required (forces urgency 5). */
  immediateAction?: boolean;
  /** Only meaningful for deprecations. */
  deprecation?: { confirmed: boolean; informationalOnly?: boolean };
  /** A Critical override only applies when `confirmed` is true. */
  override?: { reason: OverrideReason; confirmed: boolean; explanation: string };
};

export type UrgencyState = "scheduled" | "overdue" | "immediate" | "unknown" | "resolved";

export type Urgency = {
  /** null only when the deadline is unknown. */
  score: Scale | null;
  state: UrgencyState;
  daysRemaining: number | null;
  /** Short human label, e.g. "in 9 days", "12 days overdue", "Unknown deadline". */
  label: string;
};

export type Adjustment = {
  kind: "critical_override" | "deprecation_floor";
  from: PriorityLevel;
  to: PriorityLevel;
  explanation: string;
};

export type PriorityResult = {
  /** Final score after any adjustments, rounded and clamped to 0-100. */
  score: number;
  /** Final level, always consistent with `score`. */
  level: PriorityLevel;
  /** Score straight from the formula, before any adjustment. */
  calculatedScore: number;
  calculatedLevel: PriorityLevel;
  /** Unrounded formula result, for showing the working. */
  rawScore: number;
  impact: Scale;
  exposure: Scale;
  urgency: Urgency;
  /** Points each dimension contributes: impact max 45, urgency max 30, exposure max 25. */
  points: { impact: number; urgency: number; exposure: number };
  /** True when urgency is unknown, so the score is a floor, not a full assessment. */
  provisional: boolean;
  /**
   * Only set when urgency is unknown. The possible FINAL scores once a deadline is confirmed, i.e. after
   * every safeguard (deprecation floor, Critical override) has been applied at each end:
   *   min = the floor (urgency counted as 1). This is always equal to `score`.
   *   max = the potential maximum (urgency 5).
   */
  range: {
    min: number;
    minLevel: PriorityLevel;
    max: number;
    maxLevel: PriorityLevel;
    /** The same two ends from the bare formula, before safeguards. For transparency. */
    unadjustedMin: number;
    unadjustedMax: number;
    /** Which safeguards change either end of the range. */
    rules: Adjustment["kind"][];
    /** min === max: a confirmed deadline could not change this score. */
    fixed: boolean;
  } | null;
  adjustments: Adjustment[];
};

/* ---------- Calculation ---------- */

function dayNumber(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86_400_000);
}

export function daysBetween(fromIso: string, toIso: string) {
  return dayNumber(toIso) - dayNumber(fromIso);
}

/** Urgency 1-5 from whole days remaining. Overdue (negative) is the top of the scale. */
export function urgencyFromDays(days: number): Scale {
  if (days <= 7) return 5; // 0-7 days, and overdue
  if (days <= 30) return 4;
  if (days <= 90) return 3;
  if (days <= 180) return 2;
  return 1;
}

export function levelForScore(score: number): PriorityLevel {
  if (score >= BAND_MIN.critical) return "critical";
  if (score >= BAND_MIN.high) return "high";
  if (score >= BAND_MIN.medium) return "medium";
  return "low";
}

/**
 * The formula. Integer arithmetic first (45I + 30U + 25E - 100) / 4 so there is no
 * floating-point drift at rounding boundaries. Algebraically identical to
 * 25 x (0.45I + 0.30U + 0.25E - 1).
 */
export function formulaRaw(impact: number, urgency: number, exposure: number) {
  return (45 * impact + 30 * urgency + 25 * exposure - 100) / 4;
}

export function formulaScore(impact: number, urgency: number, exposure: number) {
  return Math.min(100, Math.max(0, Math.round(formulaRaw(impact, urgency, exposure))));
}

export function resolveUrgency(
  input: Pick<ScoringInput, "deadline" | "asOf" | "resolved" | "immediateAction">,
): Urgency {
  if (input.resolved) {
    return { score: 1, state: "resolved", daysRemaining: null, label: "Resolved" };
  }
  if (input.deadline === null) {
    // Never invent a deadline. An unconfirmed "immediate" flag cannot be applied without one either,
    // unless a person has explicitly confirmed immediate action.
    if (input.immediateAction) {
      return { score: 5, state: "immediate", daysRemaining: null, label: "Immediate action confirmed" };
    }
    return { score: null, state: "unknown", daysRemaining: null, label: "Unknown deadline" };
  }
  const days = daysBetween(input.asOf, input.deadline);
  if (input.immediateAction) {
    return { score: 5, state: "immediate", daysRemaining: days, label: "Immediate action confirmed" };
  }
  const label =
    days < 0 ? `${-days} ${-days === 1 ? "day" : "days"} overdue` : days === 0 ? "Today" : days === 1 ? "Tomorrow" : `in ${days} days`;
  return { score: urgencyFromDays(days), state: days < 0 ? "overdue" : "scheduled", daysRemaining: days, label };
}

const round1 = (n: number) => Math.round(n * 10) / 10;

/**
 * The complete scoring pipeline for one urgency value: formula, then safeguards.
 * This is the ONLY place a final score is produced. Both the real score and each
 * end of a provisional range come from here, so they can never disagree.
 */
function evaluate(input: ScoringInput, urgency: Scale) {
  const calculatedScore = formulaScore(input.impact, urgency, input.exposure);
  let score = calculatedScore;
  const adjustments: Adjustment[] = [];

  // Safeguard 1: a confirmed, non-optional deprecation is at least Medium.
  const dep = input.deprecation;
  if (dep && dep.confirmed && !dep.informationalOnly && levelForScore(score) === "low") {
    adjustments.push({
      kind: "deprecation_floor",
      from: "low",
      to: "medium",
      explanation:
        "Raised to Medium: a confirmed deprecation has a minimum priority of Medium unless it is optional or informational.",
    });
    score = BAND_MIN.medium;
  }

  // Safeguard 2: a CONFIRMED critical condition overrides the formula. Unconfirmed claims never do.
  const ov = input.override;
  if (ov && ov.confirmed && levelForScore(score) !== "critical") {
    adjustments.push({
      kind: "critical_override",
      from: levelForScore(score),
      to: "critical",
      explanation: `${OVERRIDE_REASON_LABEL[ov.reason]}. ${ov.explanation}`,
    });
    score = BAND_MIN.critical;
  }

  return { calculatedScore, score, adjustments };
}

export function scoreChange(input: ScoringInput): PriorityResult {
  const urgency = resolveUrgency(input);
  const provisional = urgency.score === null;
  // Unknown urgency counts as the scale minimum (1): a floor that never inflates the score.
  const u = (urgency.score ?? 1) as Scale;

  const rawScore = formulaRaw(input.impact, u, input.exposure);
  const { calculatedScore, score, adjustments } = evaluate(input, u);
  const level = levelForScore(score);

  let range: PriorityResult["range"] = null;
  if (provisional) {
    // Floor and potential maximum, each with every safeguard applied.
    const lo = evaluate(input, 1);
    const hi = evaluate(input, 5);
    const rules = [...new Set([...lo.adjustments, ...hi.adjustments].map((a) => a.kind))];
    range = {
      min: lo.score,
      minLevel: levelForScore(lo.score),
      max: hi.score,
      maxLevel: levelForScore(hi.score),
      unadjustedMin: lo.calculatedScore,
      unadjustedMax: hi.calculatedScore,
      rules,
      fixed: lo.score === hi.score,
    };
  }

  return {
    score,
    level,
    calculatedScore,
    calculatedLevel: levelForScore(calculatedScore),
    rawScore,
    impact: input.impact,
    exposure: input.exposure,
    urgency,
    points: {
      impact: round1(25 * WEIGHTS.impact * (input.impact - 1)),
      urgency: round1(25 * WEIGHTS.urgency * (u - 1)),
      exposure: round1(25 * WEIGHTS.exposure * (input.exposure - 1)),
    },
    provisional,
    range,
    adjustments,
  };
}
