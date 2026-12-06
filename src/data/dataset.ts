import { daysBetween, scoreChange } from "@/lib/scoring";
import raw from "./verified/records.json";
import type { Change, ChangeRecord } from "./types";

/**
 * The verified dataset: real changes taken from official vendor documentation.
 * Every record lists its sources. Nothing here is invented, and nothing is mixed in from test data.
 * The JSON is validated by tests/dataset.test.ts.
 */
export const records = raw as unknown as ChangeRecord[];

const cache = new Map<string, Change[]>();

/**
 * Scores every record against an explicit reference date. Pure: the same date always gives the
 * same result. Results are cached per date, so re-renders are free.
 * This is the only place records are scored, so all pages see identical priorities.
 */
export function scoreRecords(asOf: string): Change[] {
  const hit = cache.get(asOf);
  if (hit) return hit;
  const scored = records.map((r): Change => {
    const a = r.assessment;
    const priority = scoreChange({
      impact: a.impact.score,
      exposure: a.exposure.score,
      deadline: r.deadline,
      asOf,
      resolved: r.status === "Closed",
      immediateAction: a.immediateAction,
      override: a.override,
      deprecation: r.deprecation,
    });
    const publishedOn = r.announced ?? r.deprecatedOn;
    return {
      ...r,
      priority,
      asOf,
      daysToDeadline: r.deadline === null ? null : daysBetween(asOf, r.deadline),
      publishedOn,
      daysSincePublished: publishedOn === null ? null : daysBetween(publishedOn, asOf),
    };
  });
  cache.set(asOf, scored);
  return scored;
}

/** Latest date any record was checked against its sources. */
export const LAST_VERIFIED = records.reduce((m, r) => (r.verifiedOn > m ? r.verifiedOn : m), "0000-00-00");
