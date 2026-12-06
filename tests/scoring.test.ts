import { test } from "node:test";
import assert from "node:assert/strict";
import {
  BAND_RANGE,
  formulaRaw,
  formulaScore,
  levelForScore,
  scoreChange,
  urgencyFromDays,
  type Scale,
  type ScoringInput,
} from "../src/lib/scoring.ts";

const AS_OF = "2026-11-29";
const plusDays = (n: number) => {
  const d = new Date(Date.UTC(2026, 10, 29 + n));
  return d.toISOString().slice(0, 10);
};
const base = (over: Partial<ScoringInput> = {}): ScoringInput => ({
  impact: 3,
  exposure: 3,
  deadline: plusDays(60),
  asOf: AS_OF,
  ...over,
});

test("worked example from the spec: Impact 4, Urgency 2, Exposure 3 = 54", () => {
  assert.equal(formulaRaw(4, 2, 3), 53.75);
  assert.equal(formulaScore(4, 2, 3), 54);
});

test("score extremes: all 1s = 0, all 5s = 100", () => {
  assert.equal(formulaScore(1, 1, 1), 0);
  assert.equal(formulaScore(5, 5, 5), 100);
});

test("integer formula matches the written formula for all 125 combinations", () => {
  for (let i = 1; i <= 5; i++)
    for (let u = 1; u <= 5; u++)
      for (let e = 1; e <= 5; e++) {
        const written = 25 * (0.45 * i + 0.3 * u + 0.25 * e - 1);
        assert.ok(Math.abs(formulaRaw(i, u, e) - written) < 1e-9, `${i}/${u}/${e}`);
        const s = formulaScore(i, u, e);
        assert.ok(s >= 0 && s <= 100);
        assert.ok(Number.isInteger(s));
      }
});

test("band thresholds: exact boundaries", () => {
  const cases: [number, string][] = [
    [0, "low"], [34, "low"], [35, "medium"], [54, "medium"],
    [55, "high"], [71, "high"], [72, "critical"], [100, "critical"],
  ];
  for (const [score, level] of cases) assert.equal(levelForScore(score), level, `score ${score}`);
  assert.deepEqual(BAND_RANGE.critical, [72, 100]);
  assert.deepEqual(BAND_RANGE.high, [55, 71]);
  assert.deepEqual(BAND_RANGE.medium, [35, 54]);
  assert.deepEqual(BAND_RANGE.low, [0, 34]);
});

test("every one of the four bands is reachable from real inputs", () => {
  const seen = new Set<string>();
  for (let i = 1; i <= 5; i++)
    for (let u = 1; u <= 5; u++)
      for (let e = 1; e <= 5; e++) seen.add(levelForScore(formulaScore(i, u, e)));
  assert.deepEqual([...seen].sort(), ["critical", "high", "low", "medium"]);
});

test("rounding: 32.5 rounds half up to 33, 54.5 rounds to 55 (High boundary)", () => {
  assert.equal(formulaRaw(2, 3, 2), 32.5);
  assert.equal(formulaScore(2, 3, 2), 33);
  // I4 U3 E2 = 55.0 exactly: lands on the High boundary
  assert.equal(formulaScore(4, 3, 2), 55);
  assert.equal(levelForScore(formulaScore(4, 3, 2)), "high");
});

test("urgency scale boundaries (days remaining)", () => {
  const cases: [number, Scale][] = [
    [-30, 5], [-1, 5], [0, 5], [7, 5], [8, 4], [30, 4], [31, 3], [90, 3], [91, 2], [180, 2], [181, 1], [400, 1],
  ];
  for (const [days, expected] of cases) assert.equal(urgencyFromDays(days), expected, `${days} days`);
});

test("scoreChange derives urgency from the deadline", () => {
  const r = scoreChange(base({ deadline: plusDays(9), impact: 5, exposure: 3 }));
  assert.equal(r.urgency.score, 4);
  assert.equal(r.urgency.state, "scheduled");
  assert.equal(r.score, 80);
  assert.equal(r.level, "critical");
});

test("missing deadline: urgency is Unknown, result is provisional with an explicit range", () => {
  const r = scoreChange(base({ deadline: null, impact: 4, exposure: 3 }));
  assert.equal(r.urgency.score, null);
  assert.equal(r.urgency.state, "unknown");
  assert.equal(r.urgency.label, "Unknown deadline");
  assert.equal(r.provisional, true);
  assert.ok(r.range);
  assert.equal(r.range!.min, formulaScore(4, 1, 3));
  assert.equal(r.range!.max, formulaScore(4, 5, 3));
  assert.equal(r.score, r.range!.min, "provisional score is the floor, never inflated");
});

test("a known deadline is never provisional and has no range", () => {
  const r = scoreChange(base());
  assert.equal(r.provisional, false);
  assert.equal(r.range, null);
});

test("unknown deadline does not silently become urgent", () => {
  const r = scoreChange(base({ deadline: null, impact: 5, exposure: 5 }));
  assert.equal(r.points.urgency, 0);
});

test("overdue deadline does NOT automatically make a change Critical", () => {
  const r = scoreChange(base({ deadline: plusDays(-20), impact: 2, exposure: 2 }));
  assert.equal(r.urgency.state, "overdue");
  assert.equal(r.urgency.score, 5);
  assert.notEqual(r.level, "critical");
  assert.equal(r.level, "medium");
  assert.match(r.urgency.label, /20 days overdue/);
});

test("overdue with minimal impact stays Low", () => {
  const r = scoreChange(base({ deadline: plusDays(-5), impact: 1, exposure: 1 }));
  assert.equal(r.level, "low");
});

test("confirmed Critical override raises to Critical and records why", () => {
  const r = scoreChange(
    base({
      impact: 3, exposure: 3, deadline: plusDays(92),
      override: { reason: "security_threat", confirmed: true, explanation: "Advisory confirmed." },
    }),
  );
  assert.equal(r.calculatedLevel, "medium");
  assert.equal(r.level, "critical");
  assert.ok(r.score >= 72);
  assert.equal(r.adjustments.length, 1);
  assert.equal(r.adjustments[0].kind, "critical_override");
  assert.match(r.adjustments[0].explanation, /Confirmed critical security threat/);
});

test("UNCONFIRMED override is ignored", () => {
  const r = scoreChange(
    base({ override: { reason: "major_outage", confirmed: false, explanation: "Rumoured." } }),
  );
  assert.equal(r.adjustments.length, 0);
  assert.equal(r.level, r.calculatedLevel);
});

test("override does nothing extra when the formula is already Critical", () => {
  const r = scoreChange(
    base({
      impact: 5, exposure: 5, deadline: plusDays(3),
      override: { reason: "data_loss", confirmed: true, explanation: "x" },
    }),
  );
  assert.equal(r.adjustments.length, 0);
  assert.equal(r.score, 100);
});

test("confirmed deprecation has a minimum of Medium", () => {
  const r = scoreChange(base({ impact: 1, exposure: 2, deadline: plusDays(260), deprecation: { confirmed: true } }));
  assert.equal(r.calculatedLevel, "low");
  assert.equal(r.level, "medium");
  assert.equal(r.score, 35);
  assert.equal(r.adjustments[0].kind, "deprecation_floor");
});

test("optional/informational or unconfirmed deprecation gets NO floor", () => {
  const a = scoreChange(base({ impact: 1, exposure: 1, deadline: plusDays(260), deprecation: { confirmed: true, informationalOnly: true } }));
  const b = scoreChange(base({ impact: 1, exposure: 1, deadline: plusDays(260), deprecation: { confirmed: false } }));
  assert.equal(a.level, "low");
  assert.equal(b.level, "low");
});

test("deprecation floor never lowers a higher priority", () => {
  const r = scoreChange(base({ impact: 5, exposure: 4, deadline: plusDays(10), deprecation: { confirmed: true } }));
  assert.equal(r.adjustments.length, 0);
  assert.equal(r.level, "critical");
});

test("override takes precedence over the deprecation floor", () => {
  const r = scoreChange(
    base({
      impact: 1, exposure: 1, deadline: plusDays(300),
      deprecation: { confirmed: true },
      override: { reason: "decommission_no_alternative", confirmed: true, explanation: "No alternative." },
    }),
  );
  assert.equal(r.level, "critical");
  assert.equal(r.adjustments.map((a) => a.kind).join(","), "deprecation_floor,critical_override");
});

test("final level always agrees with final score", () => {
  for (const impact of [1, 2, 3, 4, 5] as Scale[])
    for (const exposure of [1, 2, 3, 4, 5] as Scale[])
      for (const deadline of [null, plusDays(-3), plusDays(5), plusDays(45), plusDays(120), plusDays(400)]) {
        const r = scoreChange(base({ impact, exposure, deadline, deprecation: { confirmed: true } }));
        assert.equal(r.level, levelForScore(r.score));
        assert.ok(r.score >= 0 && r.score <= 100);
      }
});

test("confirmed immediate action forces urgency 5, even without a date", () => {
  const withDate = scoreChange(base({ immediateAction: true, deadline: plusDays(200) }));
  assert.equal(withDate.urgency.score, 5);
  assert.equal(withDate.urgency.state, "immediate");
  const noDate = scoreChange(base({ immediateAction: true, deadline: null }));
  assert.equal(noDate.urgency.score, 5);
  assert.equal(noDate.provisional, false);
});

test("resolved changes: urgency no longer applies and the score is not provisional", () => {
  const r = scoreChange(base({ resolved: true, deadline: null }));
  assert.equal(r.urgency.state, "resolved");
  assert.equal(r.provisional, false);
  assert.equal(r.range, null);
});

test("MIGRATION EFFORT is not an input: scoring has no effort parameter and is deterministic", () => {
  const a = scoreChange(base({ impact: 4, exposure: 3, deadline: plusDays(20) }));
  const b = scoreChange({ ...base({ impact: 4, exposure: 3, deadline: plusDays(20) }), effort: 5 } as ScoringInput);
  assert.equal(a.score, b.score);
  assert.equal(a.level, b.level);
});

test("points breakdown adds up to the unrounded formula score", () => {
  for (const [i, e, d] of [[4, 3, 100], [5, 5, 3], [2, 2, 250], [3, 4, 40]] as [Scale, Scale, number][]) {
    const r = scoreChange(base({ impact: i, exposure: e, deadline: plusDays(d) }));
    const sum = r.points.impact + r.points.urgency + r.points.exposure;
    assert.ok(Math.abs(sum - r.rawScore) < 0.2, `${i}/${e}/${d}: ${sum} vs ${r.rawScore}`);
  }
});

/* =====================================================================================
 * Provisional range with safeguards (unknown deadline)
 * The range must be the possible FINAL scores: every safeguard applied at each end.
 * ===================================================================================== */

const unknown = (over: Partial<ScoringInput> = {}): ScoringInput => base({ deadline: null, ...over });
const OVERRIDE = { reason: "security_threat", confirmed: true, explanation: "Confirmed in advisory." } as const;

test("range, no safeguards: floor and maximum are the plain formula (Impact 4, Exposure 3)", () => {
  const r = scoreChange(unknown({ impact: 4, exposure: 3 }));
  assert.equal(r.provisional, true);
  assert.deepEqual(r.range, {
    min: 46, minLevel: "medium", max: 76, maxLevel: "critical",
    unadjustedMin: 46, unadjustedMax: 76, rules: [], fixed: false,
  });
  assert.equal(r.score, 46, "provisional score is the floor");
  assert.equal(r.adjustments.length, 0);
});

test("range with confirmed deprecation: floor raised to Medium (Impact 1, Exposure 1), fixed at 35", () => {
  const r = scoreChange(unknown({ impact: 1, exposure: 1, deprecation: { confirmed: true } }));
  assert.equal(r.range!.unadjustedMin, 0);
  assert.equal(r.range!.unadjustedMax, 30);
  assert.equal(r.range!.min, 35);
  assert.equal(r.range!.max, 35, "even the unadjusted maximum (30, Low) is raised to the Medium floor");
  assert.equal(r.range!.minLevel, "medium");
  assert.equal(r.range!.maxLevel, "medium");
  assert.deepEqual(r.range!.rules, ["deprecation_floor"]);
  assert.equal(r.range!.fixed, true);
  assert.equal(r.score, 35);
  assert.equal(r.level, "medium");
});

test("range with confirmed deprecation: only the floor end is raised (Impact 2, Exposure 2)", () => {
  const r = scoreChange(unknown({ impact: 2, exposure: 2, deprecation: { confirmed: true } }));
  assert.equal(r.range!.unadjustedMin, 18); // 17.5 rounds half up
  assert.equal(r.range!.unadjustedMax, 48); // 47.5 rounds half up
  assert.equal(r.range!.min, 35, "raised from 18 (Low)");
  assert.equal(r.range!.max, 48, "already Medium, untouched");
  assert.deepEqual(r.range!.rules, ["deprecation_floor"]);
  assert.equal(r.range!.fixed, false);
});

test("range with confirmed deprecation can still span levels after adjustment (Impact 3, Exposure 2)", () => {
  const r = scoreChange(unknown({ impact: 3, exposure: 2, deprecation: { confirmed: true } }));
  assert.equal(r.range!.unadjustedMin, 29);
  assert.equal(r.range!.unadjustedMax, 59);
  assert.equal(r.range!.min, 35);
  assert.equal(r.range!.minLevel, "medium", "Low becomes Medium at the floor");
  assert.equal(r.range!.max, 59);
  assert.equal(r.range!.maxLevel, "high");
});

test("range with confirmed Critical override: both ends are Critical (Impact 3, Exposure 3), fixed at 72", () => {
  const r = scoreChange(unknown({ impact: 3, exposure: 3, override: OVERRIDE }));
  assert.equal(r.range!.unadjustedMin, 35);
  assert.equal(r.range!.unadjustedMax, 65);
  assert.equal(r.range!.min, 72);
  assert.equal(r.range!.max, 72, "the unadjusted maximum (65, High) is raised to the override");
  assert.equal(r.range!.minLevel, "critical");
  assert.equal(r.range!.maxLevel, "critical");
  assert.deepEqual(r.range!.rules, ["critical_override"]);
  assert.equal(r.range!.fixed, true);
  assert.equal(r.level, "critical");
  assert.equal(r.score, 72);
});

test("range with confirmed Critical override: floor raised, maximum left alone when already Critical (Impact 4, Exposure 4)", () => {
  const r = scoreChange(unknown({ impact: 4, exposure: 4, override: OVERRIDE }));
  assert.equal(r.range!.unadjustedMin, 53);
  assert.equal(r.range!.unadjustedMax, 83);
  assert.equal(r.range!.min, 72);
  assert.equal(r.range!.max, 83);
  assert.equal(r.range!.minLevel, "critical");
  assert.equal(r.range!.maxLevel, "critical");
  assert.equal(r.range!.fixed, false);
});

test("range with deprecation AND override: override wins at both ends, both rules reported", () => {
  const r = scoreChange(unknown({ impact: 1, exposure: 1, deprecation: { confirmed: true }, override: OVERRIDE }));
  assert.equal(r.range!.min, 72);
  assert.equal(r.range!.max, 72);
  assert.deepEqual(r.range!.rules, ["deprecation_floor", "critical_override"]);
  assert.equal(r.range!.minLevel, "critical");
});

test("range ignores UNCONFIRMED overrides and deprecations, and informational deprecations", () => {
  const plain = scoreChange(unknown({ impact: 1, exposure: 2 })).range!;
  for (const extra of [
    { override: { ...OVERRIDE, confirmed: false } },
    { deprecation: { confirmed: false } },
    { deprecation: { confirmed: true, informationalOnly: true } },
  ] as Partial<ScoringInput>[]) {
    const r = scoreChange(unknown({ impact: 1, exposure: 2, ...extra })).range!;
    assert.deepEqual(r, plain, JSON.stringify(extra));
    assert.deepEqual(r.rules, []);
  }
});

test("range ends are exactly what the real pipeline gives once a deadline exists", () => {
  // urgency 1 = deadline > 180 days away; urgency 5 = deadline within 7 days
  const variants: Partial<ScoringInput>[] = [
    {}, { deprecation: { confirmed: true } }, { override: OVERRIDE },
    { deprecation: { confirmed: true }, override: OVERRIDE },
    { deprecation: { confirmed: true, informationalOnly: true } },
  ];
  for (const extra of variants)
    for (let i = 1; i <= 5; i++)
      for (let e = 1; e <= 5; e++) {
        const input = { impact: i as Scale, exposure: e as Scale, ...extra };
        const range = scoreChange(unknown(input)).range!;
        const atFloor = scoreChange(base({ ...input, deadline: plusDays(300) }));
        const atMax = scoreChange(base({ ...input, deadline: plusDays(3) }));
        assert.equal(atFloor.urgency.score, 1);
        assert.equal(atMax.urgency.score, 5);
        assert.equal(range.min, atFloor.score, `floor ${JSON.stringify(input)}`);
        assert.equal(range.max, atMax.score, `max ${JSON.stringify(input)}`);
        assert.equal(range.minLevel, atFloor.level);
        assert.equal(range.maxLevel, atMax.level);
      }
});

test("range invariants hold for every input combination", () => {
  const variants: Partial<ScoringInput>[] = [
    {}, { deprecation: { confirmed: true } }, { override: OVERRIDE },
    { deprecation: { confirmed: true }, override: OVERRIDE },
  ];
  for (const extra of variants)
    for (let i = 1; i <= 5; i++)
      for (let e = 1; e <= 5; e++) {
        const r = scoreChange(unknown({ impact: i as Scale, exposure: e as Scale, ...extra }));
        const g = r.range!;
        assert.equal(r.score, g.min, "score is always the floor");
        assert.equal(r.level, g.minLevel);
        assert.ok(g.max >= g.min, "maximum is never below the floor");
        assert.ok(g.min >= 0 && g.max <= 100);
        assert.equal(g.minLevel, levelForScore(g.min), "levels come from the adjusted scores");
        assert.equal(g.maxLevel, levelForScore(g.max));
        assert.ok(g.min >= g.unadjustedMin && g.max >= g.unadjustedMax, "safeguards only ever raise a score");
        assert.equal(g.fixed, g.min === g.max);
        if (extra.override) assert.ok(g.min >= 72, "a confirmed override puts the floor in the Critical band");
        if (g.rules.length === 0) assert.deepEqual([g.min, g.max], [g.unadjustedMin, g.unadjustedMax]);
      }
});

test("no range when the deadline is known, resolved, or immediate action is confirmed", () => {
  assert.equal(scoreChange(base()).range, null);
  assert.equal(scoreChange(unknown({ resolved: true })).range, null);
  assert.equal(scoreChange(unknown({ immediateAction: true })).range, null);
});

/* =====================================================================================
 * Deterministic dates: the scoring module takes the reference date as an argument
 * ===================================================================================== */

test("same record, different reference dates: urgency follows the date passed in", () => {
  const rec = { impact: 4 as Scale, exposure: 3 as Scale, deadline: "2027-01-15" };
  const at = (asOf: string) => scoreChange({ ...rec, asOf });
  assert.equal(at("2026-11-29").urgency.score, 3); // 47 days
  assert.equal(at("2026-12-20").urgency.score, 4); // 26 days
  assert.equal(at("2027-01-10").urgency.score, 5); // 5 days
  const overdue = at("2027-01-20");
  assert.equal(overdue.urgency.state, "overdue"); // 5 days past
  assert.equal(overdue.urgency.daysRemaining, -5);
  assert.equal(at("2026-06-01").urgency.score, 1); // 228 days
  assert.ok(at("2026-11-29").score < at("2026-12-20").score, "the nearer the date, the higher the score");
});

test("scoreChange never reads the system clock", () => {
  // Build the inputs first (the helper uses new Date), then arm the guard around scoreChange alone.
  const a = base({ deadline: "2027-02-01", asOf: "2026-12-01" });
  const b = unknown({ deprecation: { confirmed: true }, override: OVERRIDE });
  const c = base({ deadline: "2026-11-01", asOf: "2026-12-01", immediateAction: true });

  const RealDate = globalThis.Date;
  const guard = new Proxy(RealDate, {
    construct() { throw new Error("scoring read the system clock (new Date)"); },
    get(target, prop, recv) {
      if (prop === "now") return () => { throw new Error("scoring read the system clock (Date.now)"); };
      return Reflect.get(target, prop, recv);
    },
  });
  let results;
  globalThis.Date = guard as DateConstructor;
  try {
    results = [scoreChange(a), scoreChange(b), scoreChange(c)];
  } finally {
    globalThis.Date = RealDate;
  }
  assert.equal(results[0].urgency.daysRemaining, 62);
  assert.equal(results[1].provisional, true);
  assert.equal(results[2].urgency.state, "immediate");
});

// The guard must actually bite: prove it would catch a clock read.
test("(meta) the clock guard really does throw on new Date() and Date.now()", () => {
  const RealDate = globalThis.Date;
  const guard = new Proxy(RealDate, {
    construct() { throw new Error("blocked"); },
    get(target, prop, recv) {
      if (prop === "now") return () => { throw new Error("blocked"); };
      return Reflect.get(target, prop, recv);
    },
  });
  globalThis.Date = guard as DateConstructor;
  try {
    assert.throws(() => new Date(), /blocked/);
    assert.throws(() => Date.now(), /blocked/);
    assert.doesNotThrow(() => Date.UTC(2026, 0, 1));
  } finally {
    globalThis.Date = RealDate;
  }
});

test("day counting is exact across month, year and leap-year boundaries", () => {
  const d = (a: string, b: string) => scoreChange({ impact: 1, exposure: 1, asOf: a, deadline: b }).urgency.daysRemaining;
  assert.equal(d("2026-12-31", "2027-01-01"), 1);
  assert.equal(d("2027-02-28", "2027-03-01"), 1);
  assert.equal(d("2028-02-28", "2028-03-01"), 2); // 2028 is a leap year
  assert.equal(d("2026-11-29", "2026-11-29"), 0);
  assert.equal(d("2027-03-01", "2027-02-28"), -1);
  assert.equal(d("2026-01-01", "2027-01-01"), 365);
});

test("deadline labels use correct singular and plural", () => {
  const label = (asOf: string, deadline: string) =>
    scoreChange({ impact: 1, exposure: 1, asOf, deadline }).urgency.label;
  assert.equal(label("2026-12-09", "2026-12-08"), "1 day overdue");
  assert.equal(label("2026-12-10", "2026-12-08"), "2 days overdue");
  assert.equal(label("2026-12-08", "2026-12-08"), "Today");
  assert.equal(label("2026-12-07", "2026-12-08"), "Tomorrow");
  assert.equal(label("2026-12-06", "2026-12-08"), "in 2 days");
});
