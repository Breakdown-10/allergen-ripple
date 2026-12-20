// Forge function handlers for the Rovo agent actions / MCP tools.
// Read-only by design: no task creation, no state writes in this pass.
import { kvs } from "@forge/kvs";
import { traceIngredientChange, listUnacknowledgedLocations } from "./rovo-tools.js";

// Same state key as src/resolvers/allergen.js so agent/MCP answers match the UI.
const STATE_KEY = "allergen-ripple-state-v1";

async function getState() {
  return (await kvs.get(STATE_KEY)) ||
    { acknowledged: {}, tasks: {}, briefs: {}, importedModel: null };
}

export async function traceIngredientChangeHandler(payload) {
  const state = await getState();
  return traceIngredientChange(state, payload && payload.changeId);
}

export async function listUnacknowledgedLocationsHandler(payload) {
  const state = await getState();
  return listUnacknowledgedLocations(state, payload && payload.changeId);
}
