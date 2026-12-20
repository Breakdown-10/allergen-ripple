import { test } from "node:test";
import assert from "node:assert/strict";
import { traceIngredientChange, listUnacknowledgedLocations } from "../src/rovo-tools.js";

const emptyState = { acknowledged: {}, tasks: {}, briefs: {}, importedModel: null };

test("trace tool returns the verified demo counts", () => {
  const r = traceIngredientChange(emptyState, "spicy-mayo-v2");
  assert.equal(r.addedAllergen, "egg");
  assert.equal(r.counts.dishes, 4);
  assert.equal(r.counts.locations, 6);
  assert.equal(r.counts.dishLocationCombos, 20);
  assert.equal(r.counts.staleSurfaces, 21);
  assert.equal(r.counts.unacknowledgedLocations, 6);
  assert.equal(r.affectedDishes.length, 4);
  assert.equal(r.locations.length, 6);
});

test("unacknowledged tool reflects acknowledgements from state", () => {
  const state = { ...emptyState, acknowledged: { "spicy-mayo-v2": ["downtown", "airport"] } };
  const r = listUnacknowledgedLocations(state, "spicy-mayo-v2");
  assert.equal(r.unacknowledgedCount, 4);
  assert.equal(r.totalAffectedLocations, 6);
  assert.ok(!r.locations.some((l) => l.name === "Downtown"));
});

test("unknown change id errors with known ids, never guesses", () => {
  assert.throws(() => traceIngredientChange(emptyState, "nope"), /Known change IDs: spicy-mayo-v2, satay-sauce-v2/);
  assert.throws(() => listUnacknowledgedLocations(emptyState, ""), /Unknown ingredient change/);
});
