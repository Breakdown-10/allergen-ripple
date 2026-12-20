// Allergen Ripple — deterministic ripple engine (no Forge dependencies).
// Every count is derived from the seed model below; nothing is hardcoded.

export const DISHES = [
  { id: "crispy-chicken-burger", name: "Crispy Chicken Burger", ingredients: ["spicy-mayo", "chicken", "bun"] },
  { id: "loaded-fries", name: "Loaded Fries", ingredients: ["spicy-mayo", "satay-sauce", "potato"] },
  { id: "chicken-wrap", name: "Chicken Wrap", ingredients: ["spicy-mayo", "satay-sauce", "chicken", "tortilla"] },
  { id: "slaw-side", name: "Slaw Side", ingredients: ["spicy-mayo", "cabbage"] },
];

const ALL_DISHES = DISHES.map((d) => d.id);
const ALL_SURFACES = ["printed-menu", "allergen-card", "delivery-listing", "staff-training"];

export const LOCATIONS = [
  { id: "downtown", name: "Downtown", dishes: ALL_DISHES, surfaces: ALL_SURFACES },
  {
    id: "airport", name: "Airport",
    dishes: ["crispy-chicken-burger", "chicken-wrap", "slaw-side"],
    surfaces: ["printed-menu", "allergen-card", "staff-training"],
  },
  { id: "university", name: "University", dishes: ALL_DISHES, surfaces: ALL_SURFACES },
  {
    id: "mall", name: "Mall",
    dishes: ["crispy-chicken-burger", "loaded-fries", "slaw-side"],
    surfaces: ALL_SURFACES,
  },
  {
    id: "suburb-north", name: "Suburb North", dishes: ALL_DISHES,
    surfaces: ["printed-menu", "allergen-card", "delivery-listing"],
  },
  {
    id: "suburb-south", name: "Suburb South",
    dishes: ["crispy-chicken-burger", "chicken-wrap"],
    surfaces: ["printed-menu", "allergen-card", "delivery-listing"],
  },
];

export const SURFACE_LABELS = {
  "printed-menu": "Printed menu",
  "allergen-card": "Allergen card",
  "delivery-listing": "Delivery-app listing",
  "staff-training": "Staff training page",
};

export const CHANGES = [
  {
    id: "spicy-mayo-v2", ingredientId: "spicy-mayo", ingredientName: "Spicy mayo",
    fromVersion: "v1", toVersion: "v2", addedAllergen: "egg",
    summary: "Supplier reformulated spicy mayo — v2 now contains egg.",
  },
  {
    id: "satay-sauce-v2", ingredientId: "satay-sauce", ingredientName: "Satay sauce",
    fromVersion: "v1", toVersion: "v2", addedAllergen: "peanut",
    summary: "Supplier reformulated satay sauce — v2 now contains peanut.",
  },
];

/**
 * Trace one ingredient change through dishes -> locations -> surfaces.
 * @param {string} changeId
 * @param {Set<string>} acknowledgedLocationIds locations that already confirmed the fix
 */
export const SEED_MODEL = { dishes: DISHES, locations: LOCATIONS, changes: CHANGES };

export function computeRipple(changeId, acknowledgedLocationIds = new Set(), model = SEED_MODEL) {
  const change = model.changes.find((c) => c.id === changeId);
  if (!change) throw new Error(`Unknown ingredient change: ${changeId}`);

  const affectedDishes = model.dishes.filter((d) => d.ingredients.includes(change.ingredientId));
  const affectedDishIds = new Set(affectedDishes.map((d) => d.id));

  const locations = model.locations.map((loc) => {
    const dishesHere = loc.dishes.filter((id) => affectedDishIds.has(id));
    return {
      id: loc.id,
      name: loc.name,
      affectedDishIds: dishesHere,
      staleSurfaces: dishesHere.length ? [...loc.surfaces] : [],
      acknowledged: acknowledgedLocationIds.has(loc.id),
    };
  }).filter((loc) => loc.affectedDishIds.length > 0);

  const open = locations.filter((l) => !l.acknowledged);
  const sum = (rows, fn) => rows.reduce((n, r) => n + fn(r), 0);

  return {
    change,
    affectedDishes,
    locations,
    counts: {
      dishes: affectedDishes.length,
      locations: locations.length,
      dishLocationCombos: sum(locations, (l) => l.affectedDishIds.length),
      staleSurfaces: sum(locations, (l) => l.staleSurfaces.length),
      unacknowledgedLocations: open.length,
      openStaleSurfaces: sum(open, (l) => l.staleSurfaces.length),
      // One fix task per affected location + one HQ verification task.
      tasksToCreate: locations.length + 1,
    },
  };
}

/** Idempotency key for task creation: one task per change + location, ever. */
export function taskKey(changeId, locationId) {
  return `allergen-ripple:${changeId}:${locationId}`;
}

const slug = (v) => v.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/**
 * Parse a simple CSV import into a model. One row per dish/location/surface:
 * dish,ingredient,location,surface
 * Example: Tomato Soup,cream,Downtown,printed-menu
 * Changes are derived per ingredient: "<ingredient> change adds <allergen>"
 * is supplied separately via allergenByIngredient, e.g. { cream: "milk" }.
 */
export function parseCsvModel(csv, allergenByIngredient = {}) {
  const rows = String(csv || "").split(/\r?\n/).map((r) => r.trim()).filter(Boolean)
    .filter((r) => !/^dish\s*,/i.test(r));
  if (!rows.length) throw new Error("CSV import is empty. Expected rows: dish,ingredient,location,surface");
  const dishes = new Map(); const locations = new Map(); const ingredients = new Set();
  for (const row of rows) {
    const [dish, ingredient, location, surface] = row.split(",").map((v) => (v || "").trim());
    if (!dish || !ingredient || !location || !surface) throw new Error(`Bad CSV row (need dish,ingredient,location,surface): ${row}`);
    const dishId = slug(dish), ingId = slug(ingredient), locId = slug(location), surfId = slug(surface);
    ingredients.add(ingId);
    if (!dishes.has(dishId)) dishes.set(dishId, { id: dishId, name: dish, ingredients: [] });
    if (!dishes.get(dishId).ingredients.includes(ingId)) dishes.get(dishId).ingredients.push(ingId);
    if (!locations.has(locId)) locations.set(locId, { id: locId, name: location, dishes: [], surfaces: [] });
    const loc = locations.get(locId);
    if (!loc.dishes.includes(dishId)) loc.dishes.push(dishId);
    if (!loc.surfaces.includes(surfId)) loc.surfaces.push(surfId);
    if (!SURFACE_LABELS[surfId]) SURFACE_LABELS[surfId] = surface;
  }
  const changes = [...ingredients].map((ingId) => ({
    id: `${ingId}-change`, ingredientId: ingId,
    ingredientName: ingId.replace(/-/g, " "),
    fromVersion: "current", toVersion: "new",
    addedAllergen: allergenByIngredient[ingId] || "new allergen (specify on import)",
    summary: `Imported change: ${ingId.replace(/-/g, " ")} formulation changed.`,
  }));
  return { dishes: [...dishes.values()], locations: [...locations.values()], changes };
}

/** Pure task plan: one task per affected location + HQ verification. */
export function planTasks(ripple) {
  const { change } = ripple;
  const dishName = (id) => ripple.affectedDishes.find((d) => d.id === id)?.name || id;
  const tasks = ripple.locations.map((loc) => ({
    key: taskKey(change.id, loc.id),
    locationId: loc.id,
    summary: `[Allergen Ripple] ${loc.name}: update ${change.addedAllergen} allergen info (${change.ingredientName} ${change.toVersion})`,
    checklist: [
      ...loc.affectedDishIds.map((id) => `Dish affected: ${dishName(id)} — now contains ${change.addedAllergen}`),
      ...loc.staleSurfaces.map((s) => `Update surface: ${SURFACE_LABELS[s] || s}`),
      "Brief staff on the change",
      "Acknowledge completion in Allergen Ripple",
    ],
  }));
  tasks.push({
    key: taskKey(change.id, "hq"),
    locationId: "hq",
    summary: `[Allergen Ripple] HQ verification: ${change.ingredientName} ${change.toVersion} adds ${change.addedAllergen}`,
    checklist: [
      `Confirm all ${ripple.locations.length} location tasks are done`,
      "Verify menus, allergen cards, delivery listings and training match the new formulation",
      "Close the rollout only when every location has acknowledged",
    ],
  });
  return tasks;
}

const esc = (v) => String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Confluence storage-format brief for a ripple. Pure + testable. */
export function briefHtml(ripple, taskLinks = [], dateIso = new Date().toISOString().slice(0, 10)) {
  const { change, counts } = ripple;
  const dishName = (id) => ripple.affectedDishes.find((d) => d.id === id)?.name || id;
  const locRows = ripple.locations.map((loc) =>
    `<tr><td>${esc(loc.name)}</td><td>${loc.affectedDishIds.map((id) => esc(dishName(id))).join(", ")}</td>` +
    `<td>${loc.staleSurfaces.map((s) => esc(SURFACE_LABELS[s] || s)).join(", ")}</td>` +
    `<td>${loc.acknowledged ? "Acknowledged" : "Awaiting acknowledgement"}</td></tr>`).join("");
  const tasks = taskLinks.length
    ? `<h2>Fix tasks</h2><ul>${taskLinks.map((t) => `<li>${esc(t.summary)}${t.key ? ` (${esc(t.key)})` : ""}</li>`).join("")}</ul>`
    : "";
  return `<p><strong>What changed:</strong> ${esc(change.summary)} (${esc(change.fromVersion)} to ${esc(change.toVersion)}, ${esc(dateIso)}).</p>` +
    `<p><strong>Added allergen: ${esc(change.addedAllergen)}.</strong> Affected: ${counts.dishes} dishes, ` +
    `${counts.locations} locations, ${counts.dishLocationCombos} dish-location combinations, ${counts.staleSurfaces} stale surfaces.</p>` +
    `<table><tbody><tr><th>Location</th><th>Affected dishes</th><th>Surfaces to update</th><th>Status</th></tr>${locRows}</tbody></table>` +
    tasks +
    `<p><em>Generated by Allergen Ripple. Seeded demo data is synthetic (fictional chain "North Fork Kitchen") unless replaced by your own import.</em></p>`;
}

export function briefTitle(ripple, dateIso = new Date().toISOString().slice(0, 10)) {
  const { change } = ripple;
  return `Allergen brief: ${change.ingredientName} ${change.toVersion} adds ${change.addedAllergen} (${dateIso})`;
}
