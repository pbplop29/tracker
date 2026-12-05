// Runnable check for the body-part week logic. Run with: npx tsx scripts/check-body-parts.ts
import assert from "node:assert/strict";
import { BODY_PARTS, buildBodyParts, weekEnd, weekStart } from "../lib/body-parts";

// Weeks run Monday to Sunday (2026-01-05 is a Monday)
assert.equal(weekStart("2026-01-05"), "2026-01-05", "Monday is its own week start");
assert.equal(weekStart("2026-01-07"), "2026-01-05", "midweek");
assert.equal(weekStart("2026-01-11"), "2026-01-05", "Sunday belongs to the week that began the Monday before");
assert.equal(weekStart("2026-01-12"), "2026-01-12", "next Monday starts a new week");
assert.equal(weekStart("2026-01-01"), "2025-12-29", "crosses the year boundary");
assert.equal(weekStart("2028-03-01"), "2028-02-28", "leap year");
assert.equal(weekEnd("2026-01-05"), "2026-01-11");
assert.equal(weekEnd("2025-12-29"), "2026-01-04");

const links = [
  { part: "chest", id: "bench", name: "Bench Press" },
  { part: "triceps", id: "bench", name: "Bench Press" }, // one exercise can train several parts
  { part: "triceps", id: "pushdown", name: "Pushdown" },
  { part: "legs", id: "squat", name: "Squat" },
];
const result = buildBodyParts(links, new Set(["bench", "unrelated"]));
const by = Object.fromEntries(result.map((r) => [r.part, r]));

assert.deepEqual(result.map((r) => r.part), [...BODY_PARTS], "always one entry per body part, in a fixed order");
assert.equal(by.chest.hit, true);
assert.equal(by.triceps.hit, true, "a shared exercise lights up every part it is assigned to");
assert.equal(by.legs.hit, false, "assigned but not logged this week stays grey");
assert.equal(by.back.hit, false, "no exercises assigned stays grey");
assert.deepEqual(by.triceps.exercises.map((e) => e.name), ["Bench Press", "Pushdown"]);
assert.deepEqual(by.abs.exercises, []);
assert.ok(buildBodyParts([], new Set()).every((r) => !r.hit), "nothing assigned, nothing hit");
console.log("body parts ok");
