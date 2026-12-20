// Read-only Rovo agent / MCP tool logic. Pure (no Forge imports) so it is
// unit-testable; src/rovo-actions.js wraps these with KVS state lookup.
// Every number comes from computeRipple — the agent must never invent counts.
import { SEED_MODEL, SURFACE_LABELS, computeRipple } from "./ripple.js";

function modelOf(state) {
  return (state && state.importedModel) || SEED_MODEL;
}

function resolveChangeId(state, changeId) {
  const model = modelOf(state);
  const id = String(changeId || "").trim();
  if (!model.changes.some((c) => c.id === id)) {
    const known = model.changes.map((c) => c.id).join(", ");
    throw new Error(
      `Unknown ingredient change "${id || "(empty)"}". Known change IDs: ${known}. ` +
      `Ask the user which change they mean; do not guess counts.`);
  }
  return { model, id };
}

function rippleFor(state, changeId) {
  const { model, id } = resolveChangeId(state, changeId);
  const ack = new Set((state && state.acknowledged && state.acknowledged[id]) || []);
  return computeRipple(id, ack, model);
}

/** trace_ingredient_change(changeId) — full deterministic impact trace. */
export function traceIngredientChange(state, changeId) {
  const r = rippleFor(state, changeId);
  const dishName = (id) => r.affectedDishes.find((d) => d.id === id)?.name || id;
  return {
    changeId: r.change.id,
    summary: r.change.summary,
    ingredient: r.change.ingredientName,
    addedAllergen: r.change.addedAllergen,
    counts: r.counts,
    affectedDishes: r.affectedDishes.map((d) => d.name),
    locations: r.locations.map((l) => ({
      name: l.name,
      affectedDishes: l.affectedDishIds.map(dishName),
      staleSurfaces: l.staleSurfaces.map((s) => SURFACE_LABELS[s] || s),
      acknowledged: l.acknowledged,
    })),
    note: "Counts are computed deterministically by Allergen Ripple from its dish/location model. " +
      "Report them exactly as returned; do not estimate or invent additional numbers. " +
      "This tool is read-only: to create fix tasks or publish the brief, use the Allergen Ripple page in Jira.",
  };
}

/** list_unacknowledged_locations(changeId) — rollout blockers only. */
export function listUnacknowledgedLocations(state, changeId) {
  const r = rippleFor(state, changeId);
  const open = r.locations.filter((l) => !l.acknowledged);
  return {
    changeId: r.change.id,
    addedAllergen: r.change.addedAllergen,
    unacknowledgedCount: open.length,
    totalAffectedLocations: r.locations.length,
    openStaleSurfaces: r.counts.openStaleSurfaces,
    locations: open.map((l) => ({
      name: l.name,
      affectedDishCount: l.affectedDishIds.length,
      staleSurfaces: l.staleSurfaces.map((s) => SURFACE_LABELS[s] || s),
    })),
    note: open.length
      ? "These locations have not yet acknowledged the allergen change; rollout is not complete until every location acknowledges in Allergen Ripple."
      : "Every affected location has acknowledged this change.",
  };
}
