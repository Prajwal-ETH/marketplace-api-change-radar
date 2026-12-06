import { test } from "node:test";
import assert from "node:assert/strict";
import { localIsoDate } from "../src/lib/dates.ts";

test("localIsoDate formats the viewer's local calendar date, zero-padded", () => {
  assert.equal(localIsoDate(new Date(2026, 2, 5, 9, 30)), "2026-03-05");
  assert.equal(localIsoDate(new Date(2026, 10, 30, 12, 0)), "2026-11-30");
});

test("localIsoDate rolls over at local midnight, not at a UTC boundary", () => {
  assert.equal(localIsoDate(new Date(2026, 11, 31, 23, 59, 59)), "2026-12-31");
  assert.equal(localIsoDate(new Date(2027, 0, 1, 0, 0, 1)), "2027-01-01");
});
