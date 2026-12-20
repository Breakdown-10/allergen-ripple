import { test } from "node:test";
import assert from "node:assert/strict";
import { computeRipple, taskKey } from "../src/ripple.js";

test("change A (spicy mayo adds egg) matches the demo maths", () => {
  const r = computeRipple("spicy-mayo-v2");
  assert.equal(r.counts.dishes, 4);
  assert.equal(r.counts.locations, 6);
  assert.equal(r.counts.dishLocationCombos, 20);
  assert.equal(r.counts.staleSurfaces, 21);
  assert.equal(r.counts.unacknowledgedLocations, 6);
  assert.equal(r.counts.tasksToCreate, 7);
});

test("change B (satay adds peanut) recomputes from the same matrix", () => {
  const r = computeRipple("satay-sauce-v2");
  assert.deepEqual(
    r.affectedDishes.map((d) => d.name).sort(),
    ["Chicken Wrap", "Loaded Fries"],
  );
  assert.equal(r.counts.dishes, 2);
  assert.equal(r.counts.locations, 6);
  assert.equal(r.counts.dishLocationCombos, 9);
  assert.equal(r.counts.tasksToCreate, 7);
});

test("acknowledging a location drops open counts, not the totals", () => {
  const r = computeRipple("spicy-mayo-v2", new Set(["downtown", "airport"]));
  assert.equal(r.counts.staleSurfaces, 21);
  assert.equal(r.counts.unacknowledgedLocations, 4);
  assert.equal(r.counts.openStaleSurfaces, 21 - 4 - 3);
});

test("unknown change is rejected; task keys are stable per change+location", () => {
  assert.throws(() => computeRipple("nope"), /Unknown ingredient change/);
  assert.equal(taskKey("spicy-mayo-v2", "mall"), "allergen-ripple:spicy-mayo-v2:mall");
  assert.notEqual(taskKey("spicy-mayo-v2", "mall"), taskKey("satay-sauce-v2", "mall"));
});

import { parseCsvModel, planTasks, briefHtml, briefTitle } from "../src/ripple.js";

test("CSV import builds a model that ripples correctly", () => {
  const csv = [
    "dish,ingredient,location,surface",
    "Tomato Soup,cream,Downtown,printed-menu",
    "Tomato Soup,cream,Downtown,allergen-card",
    "Tomato Soup,cream,Airport,printed-menu",
    "Garden Salad,cream,Downtown,printed-menu",
  ].join("\n");
  const model = parseCsvModel(csv, { cream: "milk" });
  const r = computeRipple("cream-change", new Set(), model);
  assert.equal(r.change.addedAllergen, "milk");
  assert.equal(r.counts.dishes, 2);
  assert.equal(r.counts.locations, 2);
  assert.equal(r.counts.dishLocationCombos, 3);
  assert.equal(r.counts.staleSurfaces, 3);
  assert.throws(() => parseCsvModel("only,three,fields"), /Bad CSV row/);
  assert.throws(() => parseCsvModel(""), /empty/);
});

test("task plan is 6 locations + HQ with checklists and stable keys", () => {
  const tasks = planTasks(computeRipple("spicy-mayo-v2"));
  assert.equal(tasks.length, 7);
  assert.equal(tasks[6].locationId, "hq");
  assert.ok(tasks[0].checklist.some((c) => c.includes("Printed menu")));
  assert.equal(new Set(tasks.map((t) => t.key)).size, 7);
});

test("brief html contains counts, allergen and escapes content", () => {
  const r = computeRipple("spicy-mayo-v2");
  const html = briefHtml(r, [{ summary: "Fix <Downtown>", key: "NFK-1" }], "2026-12-21");
  assert.ok(html.includes("Added allergen: egg"));
  assert.ok(html.includes("21 stale surfaces"));
  assert.ok(html.includes("Fix &lt;Downtown&gt;"));
  assert.ok(briefTitle(r, "2026-12-21").includes("adds egg"));
});
