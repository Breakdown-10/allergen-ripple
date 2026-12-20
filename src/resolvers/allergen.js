import ResolverImport from "@forge/resolver";
import apiImport, { route } from "@forge/api";

// @forge/resolver and @forge/api ship CommonJS; with "type": "module" the
// Forge webpack bundle hands us the module namespace, so the default export
// is nested one level down. Unwrap defensively (live bug 2026-12-20:
// "out_namespaceObject is not a constructor" at new Resolver()).
const Resolver = ResolverImport.default || ResolverImport;
const api = apiImport.asUser ? apiImport : apiImport.default;
import { kvs } from "@forge/kvs";
import {
  SEED_MODEL, SURFACE_LABELS, computeRipple, parseCsvModel, planTasks,
  briefHtml, briefTitle,
} from "../ripple.js";

const resolver = new Resolver();
const STATE_KEY = "allergen-ripple-state-v1";

async function getState() {
  const s = await kvs.get(STATE_KEY);
  return s || { acknowledged: {}, tasks: {}, briefs: {}, importedModel: null };
}
async function setState(s) { await kvs.set(STATE_KEY, s); }
function modelOf(state) { return state.importedModel || SEED_MODEL; }

function rippleView(state, changeId) {
  const model = modelOf(state);
  const ack = new Set(state.acknowledged[changeId] || []);
  const r = computeRipple(changeId, ack, model);
  return {
    change: r.change,
    counts: r.counts,
    affectedDishes: r.affectedDishes.map((d) => ({ id: d.id, name: d.name })),
    locations: r.locations.map((l) => ({
      ...l,
      staleSurfaceLabels: l.staleSurfaces.map((s) => SURFACE_LABELS[s] || s),
    })),
    tasks: planTasks(r).map((t) => ({ ...t, created: state.tasks[t.key] || null })),
    brief: state.briefs[changeId] || null,
  };
}

resolver.define("getBootstrap", async () => {
  const state = await getState();
  const model = modelOf(state);
  return {
    synthetic: !state.importedModel,
    changes: model.changes,
    dishNames: model.dishes.map((d) => d.name),
    locationNames: model.locations.map((l) => l.name),
  };
});

resolver.define("trace", async ({ payload }) => {
  const state = await getState();
  return rippleView(state, payload.changeId);
});

resolver.define("getProjects", async () => {
  const res = await api.asUser().requestJira(
    route`/rest/api/3/project/search?maxResults=50`, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`Jira project search failed (${res.status}): ${await res.text()}`);
  const data = await res.json();
  return (data.values || []).map((p) => ({ key: p.key, name: p.name }));
});

function adf(checklist, intro) {
  const para = (text) => ({ type: "paragraph", content: [{ type: "text", text }] });
  return {
    type: "doc", version: 1,
    content: [
      para(intro),
      { type: "bulletList", content: checklist.map((c) => ({
        type: "listItem", content: [para(`☐ ${c}`)],
      })) },
      para("Created by Allergen Ripple. Acknowledge completion in the Allergen Ripple page in Jira."),
    ],
  };
}

resolver.define("createTasks", async ({ payload }) => {
  const { changeId, projectKey } = payload;
  if (!projectKey) throw new Error("Choose a Jira project first.");
  const state = await getState();
  const view = rippleView(state, changeId);
  const created = []; const skipped = [];
  for (const task of view.tasks) {
    if (state.tasks[task.key]) { skipped.push(state.tasks[task.key]); continue; }
    const res = await api.asUser().requestJira(route`/rest/api/3/issue`, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({
        fields: {
          project: { key: projectKey },
          summary: task.summary,
          issuetype: { name: "Task" },
          labels: ["allergen-ripple"],
          description: adf(task.checklist,
            `${view.change.summary} Added allergen: ${view.change.addedAllergen}.`),
        },
      }),
    });
    if (!res.ok) throw new Error(`Creating task for ${task.locationId} failed (${res.status}): ${await res.text()}`);
    const issue = await res.json();
    const record = { key: issue.key, summary: task.summary, locationId: task.locationId };
    state.tasks[task.key] = record;
    created.push(record);
    await setState(state); // persist per issue so a mid-loop failure stays idempotent
  }
  return { created, skipped, view: rippleView(state, changeId) };
});

resolver.define("publishBrief", async ({ payload }) => {
  const { changeId } = payload;
  const state = await getState();
  if (state.briefs[changeId]) return { brief: state.briefs[changeId], view: rippleView(state, changeId), existing: true };
  const view = rippleView(state, changeId);
  const taskLinks = view.tasks.filter((t) => t.created)
    .map((t) => ({ summary: t.summary, key: t.created.key }));

  const spacesRes = await api.asUser().requestConfluence(
    route`/wiki/api/v2/spaces?limit=25`, { headers: { Accept: "application/json" } });
  if (!spacesRes.ok) throw new Error(
    `Confluence space lookup failed (${spacesRes.status}). Is Allergen Ripple also installed in Confluence on this site? ${await spacesRes.text()}`);
  const spaces = (await spacesRes.json()).results || [];
  if (!spaces.length) throw new Error("No Confluence space found on this site to publish the brief into.");
  const space = spaces.find((s) => s.type === "global") || spaces[0];

  const dateIso = new Date().toISOString().slice(0, 10);
  let title = briefTitle({ change: view.change }, dateIso);
  const createPage = (pageTitle) => api.asUser().requestConfluence(route`/wiki/api/v2/pages`, {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify({
      spaceId: space.id, status: "current", title: pageTitle,
      body: { representation: "storage", value: briefHtml(
        { change: view.change, counts: view.counts, affectedDishes: view.affectedDishes, locations: view.locations },
        taskLinks, dateIso) },
    }),
  });
  let res = await createPage(title);
  if (!res.ok) {
    const errText = await res.text();
    // Re-publishing after a demo reset hits the same dated title; retry once
    // with a time suffix instead of failing the rollout.
    if (!/already exists/i.test(errText)) {
      throw new Error(`Confluence page creation failed (${res.status}): ${errText}`);
    }
    title = `${title} ${new Date().toISOString().slice(11, 19).replace(/:/g, "")}`;
    res = await createPage(title);
    if (!res.ok) throw new Error(`Confluence page creation failed (${res.status}): ${await res.text()}`);
  }
  const page = await res.json();
  const brief = { id: page.id, title, spaceKey: space.key, url: page._links?.webui || null };
  state.briefs[changeId] = brief;
  await setState(state);
  return { brief, view: rippleView(state, changeId), existing: false };
});

resolver.define("acknowledge", async ({ payload }) => {
  const { changeId, locationId, acknowledged } = payload;
  const state = await getState();
  const set = new Set(state.acknowledged[changeId] || []);
  if (acknowledged) set.add(locationId); else set.delete(locationId);
  state.acknowledged[changeId] = [...set];
  await setState(state);
  return rippleView(state, changeId);
});

resolver.define("importCsv", async ({ payload }) => {
  const allergen = {};
  if (payload.ingredient && payload.allergen) {
    allergen[payload.ingredient.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-")] = payload.allergen.trim();
  }
  const model = parseCsvModel(payload.csv, allergen);
  const state = await getState();
  state.importedModel = model;
  state.acknowledged = {}; state.tasks = {}; state.briefs = {};
  await setState(state);
  return { changes: model.changes, synthetic: false };
});

resolver.define("resetDemo", async () => {
  await setState({ acknowledged: {}, tasks: {}, briefs: {}, importedModel: null });
  return { ok: true };
});

export const handler = resolver.getDefinitions();
