import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { scoreChange, formulaScore, levelForScore, type Scale } from "../src/lib/scoring.ts";

/* Quality gate for the verified dataset. It reads the real JSON the app ships. */

type Rec = any;
const records: Rec[] = JSON.parse(readFileSync(new URL("../src/data/verified/records.json", import.meta.url), "utf8"));
const typesSrc = readFileSync(new URL("../src/data/types.ts", import.meta.url), "utf8");
const WORKFLOWS = [...typesSrc.slice(typesSrc.indexOf("ALL_WORKFLOWS")).matchAll(/"([^"]+)",/g)].map((m) => m[1]);
const TYPES = [...typesSrc.slice(typesSrc.indexOf("export type ChangeType"), typesSrc.indexOf("export type Status")).matchAll(/"([^"]+)"/g)].map((m) => m[1]);

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const isIso = (v: unknown) => typeof v === "string" && ISO.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v);
const HOSTS: Record<string, string[]> = {
  amazon: ["developer-docs.amazon.com", "developer-docs.amazon"],
  shopify: ["shopify.dev", "changelog.shopify.com"],
  ebay: ["developer.ebay.com"],
};

test("dataset size and platform balance", () => {
  assert.ok(records.length >= 15 && records.length <= 20, `got ${records.length}`);
  const by = (m: string) => records.filter((r) => r.marketplace === m).length;
  for (const m of ["amazon", "shopify", "ebay"]) assert.ok(by(m) >= 4, `${m}: ${by(m)}`);
});

test("ids are unique and use the real-record format (never DEMO)", () => {
  const ids = records.map((r) => r.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) assert.match(id, /^(AMZ|SHP|EBY)-\d{3}$/);
  for (const r of records) {
    const prefix = { amazon: "AMZ", shopify: "SHP", ebay: "EBY" }[r.marketplace as string];
    assert.ok(r.id.startsWith(prefix + "-"), `${r.id} vs ${r.marketplace}`);
  }
});

test("no demo, mock or placeholder content anywhere in the dataset", () => {
  const text = JSON.stringify(records);
  for (const bad of [/DEMO-/i, /\bdemo\b/i, /\bmock/i, /lorem/i, /placeholder/i, /\bTODO\b/, /example\.com/i, /\bfake\b/i, /invented/i, /illustrative/i])
    assert.doesNotMatch(text, bad, String(bad));
});

test("priority is never stored: only the scoring engine produces it", () => {
  for (const r of records)
    for (const k of ["priority", "severity", "score", "priorityScore", "riskScore", "level", "urgency"])
      assert.ok(!(k in r), `${r.id} stores '${k}'`);
});

test("required fields are present and well-typed", () => {
  for (const r of records) {
    for (const k of ["title", "apiService", "summary", "impact", "action", "verificationNotes", "verifiedOn", "detected"])
      assert.ok(typeof r[k] === "string" && r[k].trim().length > 0, `${r.id}.${k}`);
    assert.ok(TYPES.includes(r.type), `${r.id} type ${r.type}`);
    assert.ok(Array.isArray(r.affected) && r.affected.length > 0, `${r.id}.affected`);
    assert.ok(Array.isArray(r.workflows) && r.workflows.length > 0, `${r.id}.workflows`);
    for (const w of r.workflows) assert.ok(WORKFLOWS.includes(w), `${r.id} workflow '${w}'`);
    assert.ok(["Open", "Closed"].includes(r.status));
    assert.ok(Array.isArray(r.unknowns) && r.unknowns.length > 0 && r.unknowns.every((u: string) => u.trim()), `${r.id}.unknowns`);
    assert.ok(r.title.length <= 130, `${r.id} title length`);
  }
});

test("dates are valid ISO and consistent", () => {
  for (const r of records) {
    for (const k of ["announced", "deprecatedOn", "deadline"]) assert.ok(r[k] === null || isIso(r[k]), `${r.id}.${k}`);
    assert.ok(isIso(r.verifiedOn) && isIso(r.detected));
    if (r.announced && r.deprecatedOn) {
      // A vendor may announce before OR after the date it lists as the deprecation date, so no ordering is
      // assumed. The two dates must still describe the same event: a large gap usually means a typo in a year.
      const gapDays = Math.abs(Date.parse(r.announced) - Date.parse(r.deprecatedOn)) / 864e5;
      assert.ok(gapDays <= 3 * 366, `${r.id}: announced and deprecation dates are ${Math.round(gapDays)} days apart`);
    }
    if (r.deprecatedOn && r.deadline) assert.ok(r.deprecatedOn <= r.deadline, `${r.id}: deprecated after deadline`);
    if (r.announced && r.deadline) assert.ok(r.announced <= r.deadline, `${r.id}: announced after deadline`);
    for (const d of [r.announced, r.deprecatedOn]) if (d) assert.ok(d <= r.verifiedOn, `${r.id}: source date after verification date`);
    for (const m of r.milestones) { assert.ok(isIso(m.date) && m.label.trim(), `${r.id} milestone`); }
    for (const h of r.deadlineHistory) { assert.ok(isIso(h.deadline) && h.note.trim()); assert.notEqual(h.deadline, r.deadline, `${r.id}: history repeats current deadline`); }
    const hist = r.deadlineHistory.map((h: any) => h.deadline);
    assert.equal(new Set(hist).size, hist.length, `${r.id}: duplicate history dates`);
  }
});

test("deadlines are never invented: a null deadline is explained, a real one is described", () => {
  for (const r of records) {
    if (r.deadline === null) {
      assert.ok(r.deadlineNote && r.deadlineNote.trim().length > 20, `${r.id}: unknown deadline needs an explanation`);
      assert.equal(r.deadlineMeaning, null, `${r.id}`);
      assert.equal(r.deadlineHistory.length, 0, `${r.id}: history without a deadline`);
    } else {
      assert.ok(r.deadlineMeaning && r.deadlineMeaning.trim(), `${r.id}: deadline needs a stated meaning`);
    }
  }
  assert.ok(records.filter((r) => r.deadline === null).length >= 1, "at least one genuinely unknown deadline should exist in real data");
});

test("lifecycle state agrees with the evidence in the record", () => {
  for (const r of records) {
    assert.ok(["scheduled", "extended", "in_effect", "decommissioned"].includes(r.lifecycle.state));
    if (r.lifecycle.state === "extended") assert.ok(r.deadlineHistory.length >= 1, `${r.id}: 'extended' needs a documented earlier date`);
    if (r.deadlineHistory.length > 0) assert.equal(r.lifecycle.state, "extended", `${r.id}: a moved deadline must be state 'extended'`);
  }
});

test("a passed deadline is never treated as proof of removal", () => {
  for (const r of records) {
    const passed = r.deadline !== null && r.deadline <= r.verifiedOn;
    const l = r.lifecycle;
    if (passed) assert.equal(typeof l.outcomeConfirmed, "boolean", `${r.id}: a passed deadline needs an explicit outcomeConfirmed`);
    if (!passed) assert.equal(l.outcomeConfirmed, undefined, `${r.id}: outcomeConfirmed only applies once the deadline has passed`);
    if (l.state === "decommissioned" || l.state === "in_effect") assert.equal(l.outcomeConfirmed, true, `${r.id}: '${l.state}' needs vendor confirmation`);
    if (passed && l.state !== "decommissioned" && l.state !== "in_effect") {
      assert.equal(l.outcomeConfirmed, false, `${r.id}`);
      const text = [...r.unknowns, r.assessment.confidenceWhy].join(" ");
      assert.match(text, /no official (statement|confirmation|post-deadline)|not (been )?confirmed|confirm/i, `${r.id}: must say that the outcome is unconfirmed`);
    }
    if (l.outcomeConfirmed === false) assert.equal(r.type === "Removal", false, `${r.id}: type 'Removal' is only for confirmed removals`);
  }
});

test("'decommissioned' needs an official statement and a schedule/status source that was opened", () => {
  for (const r of records.filter((x) => x.lifecycle.state === "decommissioned")) {
    assert.ok(r.sources.some((s: any) => s.access === "opened"), `${r.id}: no opened source`);
    assert.match(r.verificationNotes, /decommissioned/i, `${r.id}: verification notes must record the vendor's statement`);
    assert.equal(r.type, "Removal", `${r.id}`);
  }
});

test("apiStillWorks is only recorded where the vendor explicitly says so (decommissioned)", () => {
  for (const r of records) {
    if ("apiStillWorks" in r.lifecycle) assert.equal(r.lifecycle.state, "decommissioned", `${r.id}: apiStillWorks without a vendor statement`);
    if (r.lifecycle.state === "decommissioned") assert.equal(r.lifecycle.apiStillWorks, false);
  }
  for (const id of ["AMZ-003", "AMZ-004", "AMZ-005", "SHP-003"]) assert.equal(records.find((r) => r.id === id).lifecycle.apiStillWorks, undefined, id);
});

test("records with a passed deadline do not state the outcome as fact unless confirmed", () => {
  const completed = /\b(has|have|had) been (removed|decommissioned|retired)\b|\b(was|were) (removed|decommissioned|retired)\b|\bnow (fail|returns? errors)/i;
  for (const r of records) {
    const passed = r.deadline !== null && r.deadline <= r.verifiedOn;
    if (passed && r.lifecycle.state !== "decommissioned") {
      for (const field of ["title", "summary", "impact"]) assert.doesNotMatch(r[field], completed, `${r.id}.${field}: states an unconfirmed outcome as fact`);
      assert.doesNotMatch(r.title, /\bremoved\b|\bdecommissioned\b/i, `${r.id}: title claims removal`);
    }
  }
});

test("AMZ-005: removal date passed, outcome unconfirmed (not in_effect, not decommissioned)", () => {
  const r = records.find((x) => x.id === "AMZ-005");
  assert.equal(r.deadline, "2026-07-29");
  assert.deepEqual(r.lifecycle, { state: "scheduled", outcomeConfirmed: false });
  assert.match(r.unknowns.join(" "), /no official statement was found confirming that the removal took effect/i);
});

/* ---------- eBay Post-Order API: four separate batches, checked against eBay's official lists ---------- */

// Copied from eBay's API Deprecation Status page (decommissioned table) and the Post-Order release notes.
const OFFICIAL_POST_ORDER: Record<string, { date: string; methods: string[] }> = {
  "EBY-005": { date: "2026-01-20", methods: ["Cancel Return Request", "Check Return Eligibility", "Check Shipping Label Print Eligibility", "Create Return Draft", "Delete Return Request Draft File", "Get Return Draft", "Get Return Request Draft Files", "Initiate Return Shipping Label", "Mark Return Refund Received", "Mark Return Refund Sent", "Mark Return Shipped", "Send Return Shipping Label", "Update Shipment Tracking Info", "Update Return Draft", "Upload Return Request Draft File", "Void Shipping Label"] },
  "EBY-008": { date: "2026-02-02", methods: ["Get Return Estimate", "Get Return Shipping Label", "Submit Return File", "Check Inquiry Eligibility"] },
  "EBY-009": { date: "2026-03-02", methods: ["Close Case", "Issue Case Refund", "Provide Case Shipment Info", "Provides Return Address", "Confirm Cancellation Refund"] },
  "EBY-010": { date: "2026-03-16", methods: ["Close Inquiry", "Confirm Inquiry Refund", "Create Inquiry", "Provide Inquiry Refund Info"] },
};

test("Post-Order API is four records, each with its own official date and exact methods", () => {
  for (const [id, want] of Object.entries(OFFICIAL_POST_ORDER)) {
    const r = records.find((x) => x.id === id);
    assert.ok(r, `${id} exists`);
    assert.equal(r.deadline, want.date, `${id} deadline`);
    assert.deepEqual([...r.affected].sort(), [...want.methods].sort(), `${id} methods`);
    assert.equal(r.type, "Removal");
    assert.equal(r.marketplace, "ebay");
    assert.equal(r.lifecycle.state, "decommissioned");
    assert.equal(r.lifecycle.outcomeConfirmed, true);
    assert.deepEqual(r.deadlineHistory, [], `${id}: no deadline history was documented`);
    assert.deepEqual(r.milestones, [], `${id}: batch dates belong in their own records`);
    assert.ok(r.title.includes(new Date(want.date + "T00:00:00Z").toLocaleString("en-US", { month: "long", timeZone: "UTC" })), `${id} title names its month`);
    assert.ok(r.sources.some((s: any) => s.url === "https://developer.ebay.com/develop/get-started/api-deprecation-status" && s.access === "opened"));
    assert.ok(r.sources.some((s: any) => s.kind === "release-notes" && s.access === "opened"));
  }
  const dates = Object.values(OFFICIAL_POST_ORDER).map((x) => x.date);
  assert.equal(new Set(dates).size, 4, "four distinct dates");
  const all = Object.keys(OFFICIAL_POST_ORDER).flatMap((id) => records.find((x) => x.id === id).affected);
  assert.equal(all.length, 29);
  assert.equal(new Set(all).size, 29, "no method is listed in two records");
  assert.equal(records.filter((r) => r.apiService === "Post-Order API").length, 4, "no leftover combined record");
});

test("only the Jan 20 record carries January 20 anywhere in its dates", () => {
  for (const id of ["EBY-008", "EBY-009", "EBY-010"]) {
    const r = records.find((x) => x.id === id);
    assert.notEqual(r.deadline, "2026-01-20");
    assert.ok(!JSON.stringify([r.deadlineMeaning, r.milestones, r.deadlineHistory]).includes("2026-01-20"), id);
    assert.ok(!/January 20/.test(r.title), id);
  }
});

test("every record has working-format official sources", () => {
  for (const r of records) {
    assert.ok(r.sources.length >= 1, `${r.id}: needs a source`);
    const urls = r.sources.map((s: any) => s.url);
    assert.equal(new Set(urls).size, urls.length, `${r.id}: duplicate source`);
    for (const s of r.sources) {
      assert.match(s.url, /^https:\/\/[^\s]+$/, `${r.id} url`);
      const host = new URL(s.url).hostname;
      assert.ok(HOSTS[r.marketplace].includes(host), `${r.id}: '${host}' is not an official ${r.marketplace} host`);
      assert.ok(["announcement", "schedule", "migration-guide", "documentation", "release-notes"].includes(s.kind));
      assert.ok(["opened", "excerpt", "unopened"].includes(s.access));
      assert.ok(s.label.trim() && s.publisher.trim());
    }
    assert.ok(r.sources.some((s: any) => s.access !== "unopened"), `${r.id}: at least one source must have been read`);
  }
});

test("no source is a blog, forum or third-party site", () => {
  const all = records.flatMap((r) => r.sources.map((s: any) => new URL(s.url).hostname));
  for (const h of all) assert.doesNotMatch(h, /(reddit|medium|stackoverflow|community\.|blog|webguru|prismatic|replenishradar|github|linkedin|youtube)/i, h);
});

test("no duplicate records", () => {
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const titles = records.map((r) => norm(r.title));
  assert.equal(new Set(titles).size, titles.length, "duplicate titles");
  const keys = records.map((r) => [r.marketplace, norm(r.apiService), r.deadline, r.type].join("|"));
  assert.equal(new Set(keys).size, keys.length, "same API, deadline and type twice");
  const surf = new Map<string, string>();
  for (const r of records) for (const a of r.affected) {
    const k = r.marketplace + "|" + norm(a);
    if (surf.has(k)) assert.fail(`${a} is listed in both ${surf.get(k)} and ${r.id}`);
    surf.set(k, r.id);
  }
});

test("every rating has a written reason, and exposure is flagged as an estimate", () => {
  for (const r of records) {
    const a = r.assessment;
    for (const k of ["impact", "exposure", "effort"]) {
      assert.ok(Number.isInteger(a[k].score) && a[k].score >= 1 && a[k].score <= 5, `${r.id}.${k}`);
      assert.ok(a[k].why.trim().length >= 30, `${r.id}.${k} rationale too short`);
    }
    assert.match(a.exposure.why, /estimate/i, `${r.id}: exposure must say it is an estimate`);
    assert.ok(["High", "Medium", "Low"].includes(a.confidence));
    assert.ok(a.confidenceWhy.trim().length >= 20);
    assert.ok(!a.override || a.override.confirmed === true, `${r.id}: unconfirmed override`);
    assert.equal(a.immediateAction, undefined, `${r.id}: immediate action may only be set from evidence`);
  }
});

test("Critical overrides are only used when the criteria are documented", () => {
  for (const r of records) if (r.assessment.override) assert.ok(r.assessment.override.explanation.length > 40, r.id);
  // Currently no record has confirmed evidence of a security threat, outage, data loss or no-alternative decommission.
  assert.equal(records.filter((r) => r.assessment.override).length, 0);
});

test("low-confidence records explain why", () => {
  for (const r of records.filter((x) => x.assessment.confidence === "Low")) assert.ok(r.assessment.confidenceWhy.length > 30, r.id);
});

test("confirmed deprecations carry the explicit flag the scoring floor relies on", () => {
  for (const r of records.filter((x) => x.type === "Deprecation")) assert.equal(r.deprecation?.confirmed, true, r.id);
});

/* ---------- independent recalculation of every score ---------- */

function independent(r: Rec, asOf: string) {
  const day = (iso: string) => Math.round(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / 864e5);
  const known = r.deadline !== null && r.status !== "Closed";
  const days = r.deadline === null ? null : day(r.deadline) - day(asOf);
  const U = !known ? 1 : days! <= 7 ? 5 : days! <= 30 ? 4 : days! <= 90 ? 3 : days! <= 180 ? 2 : 1;
  const I = r.assessment.impact.score, E = r.assessment.exposure.score;
  let score = Math.min(100, Math.max(0, Math.round((45 * I + 30 * U + 25 * E - 100) / 4)));
  const lvl = (s: number) => (s >= 72 ? "critical" : s >= 55 ? "high" : s >= 35 ? "medium" : "low");
  if (r.deprecation?.confirmed && !r.deprecation.informationalOnly && lvl(score) === "low") score = 35;
  if (r.assessment.override?.confirmed && lvl(score) !== "critical") score = 72;
  return { score, level: lvl(score), provisional: r.deadline === null && r.status !== "Closed" };
}

test("engine output equals an independent recalculation for every record at many reference dates", () => {
  const dates = ["2026-12-01", "2026-12-15", "2027-01-01", "2027-03-02", "2027-06-29", "2027-09-01", "2028-01-01", "2026-01-01"];
  for (const asOf of dates)
    for (const r of records) {
      const p = scoreChange({
        impact: r.assessment.impact.score as Scale, exposure: r.assessment.exposure.score as Scale,
        deadline: r.deadline, asOf, resolved: r.status === "Closed", deprecation: r.deprecation, override: r.assessment.override,
      });
      const e = independent(r, asOf);
      assert.equal(p.score, e.score, `${r.id} @ ${asOf}`);
      assert.equal(p.level, e.level, `${r.id} @ ${asOf}`);
      assert.equal(p.provisional, e.provisional, `${r.id} @ ${asOf}`);
      assert.equal(p.level, levelForScore(p.score));
      assert.ok(p.score >= 0 && p.score <= 100);
      if (p.range) { assert.equal(p.score, p.range.min); assert.ok(p.range.max >= p.range.min); }
    }
});

test("expected snapshot for 1 Dec 2026 (guards against accidental rating or date edits)", () => {
  const out: Record<string, string> = {};
  for (const r of records) {
    const p = scoreChange({ impact: r.assessment.impact.score as Scale, exposure: r.assessment.exposure.score as Scale, deadline: r.deadline, asOf: "2026-12-01", deprecation: r.deprecation });
    out[r.id] = `${p.level}:${p.provisional ? ">=" : ""}${p.score}`;
  }
  assert.deepEqual(out, {
    "AMZ-001": "high:71", "AMZ-002": "medium:46", "AMZ-003": "high:65", "AMZ-004": "medium:48", "AMZ-005": "high:59",
    "SHP-001": "critical:79", "SHP-002": "medium:50", "SHP-003": "high:70", "SHP-004": "medium:>=35", "SHP-005": "low:>=30",
    "EBY-001": "high:64", "EBY-002": "medium:46", "EBY-003": "medium:35", "EBY-004": "high:65", "EBY-005": "high:65",
    "EBY-006": "medium:>=35", "EBY-007": "medium:35",
    "EBY-008": "medium:48", "EBY-009": "high:59", "EBY-010": "high:59",
  });
  void formulaScore;
});


/* ---------- SHP-001: which apps the token requirement reaches ---------- */

test("SHP-001 keeps every distinct milestone and separates the affected app categories", () => {
  const r = records.find((x) => x.id === "SHP-001");
  assert.equal(r.type, "New requirement");
  assert.equal(r.deadline, "2027-01-01");
  const byDate = Object.fromEntries(r.milestones.map((m: any) => [m.date, m.label]));
  for (const d of ["2026-12-01", "2027-01-01", "2027-01-15", "2027-04-01"]) assert.ok(byDate[d], `milestone ${d}`);
  assert.match(byDate["2027-01-01"], /delisted/i);
  assert.match(byDate["2027-01-01"], /existing installs keep working/i);
  assert.match(byDate["2027-01-15"], /warning/i);
  assert.match(byDate["2027-04-01"], /403/);
  assert.match(byDate["2026-12-01"], /created before this date may keep their existing offline tokens/i);
  const dates = r.milestones.map((m: any) => m.date);
  assert.deepEqual(dates, [...dates].sort(), "milestones are in date order");
  assert.equal(new Set(dates).size, dates.length);
  // categories
  assert.match(r.whoAffected, /Existing public apps/);
  assert.match(r.whoAffected, /New custom apps and apps created by merchants on or after December 1, 2026/);
  assert.match(r.whoAffected, /created before December 1, 2026/);
  assert.match(r.whoAffected, /Payments Apps API/);
});

test("SHP-001 never implies that all existing custom apps must migrate", () => {
  const r = records.find((x) => x.id === "SHP-001");
  const text = JSON.stringify([r.summary, r.whoAffected, r.impact, r.action, r.migrationPath, r.deadlineMeaning, r.milestones]);
  assert.doesNotMatch(text, /all custom apps/i);
  assert.doesNotMatch(text, /Custom apps, apps created by merchants and online access tokens are not affected/);
  assert.match(r.summary, /created before December 1, 2026 may keep their existing offline tokens/);
  assert.match(r.action, /may keep existing tokens under the documented scope/);
});

test("SHP-001 sources include Shopify's migration guide and the October 27 update, both opened", () => {
  const r = records.find((x) => x.id === "SHP-001");
  for (const url of [
    "https://shopify.dev/docs/apps/build/authentication-authorization/migrate-to-expiring-offline-access-tokens",
    "https://shopify.dev/changelog/posts/migrate-to-expiring-offline-access-tokens-before-january-2027",
  ]) assert.equal(r.sources.find((s: any) => s.url === url)?.access, "opened", url);
});

/* ---------- SHP-005: legacy is not a retirement date ---------- */

test("SHP-005 is a New requirement with no deprecation flag, and no invented retirement date", () => {
  const r = records.find((x) => x.id === "SHP-005");
  assert.equal(r.type, "New requirement");
  assert.equal(r.deprecation, undefined, "no confirmed-deprecation flag");
  assert.equal(r.deprecatedOn, null, "a legacy designation is not a deprecation date");
  assert.equal(r.deadline, null);
  assert.equal(r.deadlineMeaning, null);
  assert.match(r.deadlineNote, /No universal removal or migration deadline for existing integrations was identified in the reviewed official sources/);
  assert.match(r.summary, /legacy API as of October 1, 2024/);
  assert.match(r.summary, /new public apps must be built exclusively with the GraphQL Admin API/);
  assert.match(r.summary, /not a retirement notice/);
  assert.ok(r.milestones.some((m: any) => m.date === "2024-10-01" && /legacy/i.test(m.label)), "legacy designation kept as context");
  assert.ok(r.milestones.some((m: any) => m.date === "2025-04-01"));
  assert.equal(r.sources[0].url, "https://shopify.dev/docs/api/admin-rest");
});

test("SHP-005 no longer receives the confirmed-deprecation Medium floor", () => {
  const r = records.find((x) => x.id === "SHP-005");
  const p = scoreChange({
    impact: r.assessment.impact.score as Scale, exposure: r.assessment.exposure.score as Scale,
    deadline: r.deadline, asOf: "2026-12-01", deprecation: r.deprecation, override: r.assessment.override,
  });
  assert.equal(p.adjustments.length, 0, "no floor and no override");
  assert.equal(p.provisional, true);
  assert.equal(p.level, "low");
  assert.equal(p.score, 30, "formula floor: Impact 2, Urgency counted as 1, Exposure 4");
  assert.deepEqual([p.range!.min, p.range!.max, p.range!.minLevel, p.range!.maxLevel], [30, 60, "low", "high"]);
  assert.deepEqual(p.range!.rules, []);
});

test("the dates check no longer assumes announcements precede deprecation dates", () => {
  const src = readFileSync(new URL("./dataset.test.ts", import.meta.url), "utf8");
  assert.doesNotMatch(src, /\|\|\s*true\)/, "no always-true assertion");
});
