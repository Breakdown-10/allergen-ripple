# Devpost submission — Allergen Ripple (Codegeist 2026)

- **Name:** Allergen Ripple
- **Tagline:** One supplier swap. Every dish, location and menu it touches — traced in one click, fixed with Jira tasks.
- **Category:** Apps for Specialized Industries
- **Bonus categories:** Best Agents (Rovo) + Best app with Atlassian MCP — one
  Rovo agent ("Allergen Ripple Assistant") and a `rovo:mcp` server exposing the
  same two read-only tools: `trace_ingredient_change(changeId)` and
  `list_unacknowledged_locations(changeId)`. Both call the same deterministic
  engine as the UI, so the agent reports exact counts and never invents them.
  Try it: open Rovo Chat on the site, pick the Allergen Ripple Assistant, ask
  "What does the spicy mayo change affect?" or "Which locations haven't
  acknowledged the egg allergen change?" MCP tools are also available to
  custom agents in Rovo Studio (external MCP clients need an admin to enable
  exposure per site, per Atlassian's Preview flow).
- **Installation link:** [fill at submit]
- **Developer Console App ID:** b4eb5db7-bda9-47a1-8396-1017c37a7b08
- **Demo video (public YouTube, <5 min):** [fill at submit]
- **GitHub repo:** [fill at submit]

## Inspiration
When a supplier reformulates an ingredient, allergen information goes stale in a
dozen places at once — printed menus, allergen cards, delivery apps, staff
training, at every location. Chains chase this with spreadsheets and group
chat; a missed surface is a customer-safety and legal risk. The context to fix
it (dishes, locations, surfaces, owners) is exactly the kind of connected
organisational knowledge that lives across Jira and Confluence — it just was
not connected.

## What it does
Pick an ingredient change (seeded demo: spicy mayo v2 now contains egg).
Allergen Ripple traces it through recipes to dishes, locations and every
customer/staff surface, and shows the blast radius: 4 dishes, 6 locations,
20 dish-location combinations, 21 stale surfaces. One confirmed click creates
a Jira task per location (plus HQ verification), each with its exact checklist;
re-clicking never duplicates. A second click publishes a corrected allergen
brief to Confluence. Locations acknowledge as they fix their surfaces, and the
open counts drop. A second seeded change (satay sauce adds peanut) and a CSV
import prove the trace is computed, not hardcoded.

## How we built it
Forge app with UI Kit (`jira:globalPage`, `jira:issuePanel`). A deterministic,
unit-tested ripple engine over an ingredient→dish→location→surface model —
no LLM guessing at safety data. Resolvers create Jira issues via REST v3 and
Confluence pages via REST v2, all `asUser()`, with acknowledgement, task and
brief state in Forge KVS. Every count in the UI is derived from the model.

## Challenges
[Fill with real ones from the build: cross-product Jira→Confluence install and
scopes, idempotent task creation, Forge CLI environment.]

## Accomplishments
A complete loop in one app: trace → owned tasks → published brief →
acknowledgement tracking, with a zero-setup seeded demo judges can run in
under a minute.

## What we learned
[Fill honestly at submit.]

## What's next
Live supplier/menu system sync instead of CSV, Teamwork Graph ingestion so
Rovo can answer "what does this ingredient change touch?", delivery-platform
listing updates, and per-location surface owners.

## Testing instructions
Install into both Jira and Confluence on the same site, open Allergen Ripple
from the Jira Apps menu, run the seeded spicy-mayo change, create tasks,
publish the brief, then try the satay change and the CSV import.
App ID: b4eb5db7-bda9-47a1-8396-1017c37a7b08. Installation link: [fill].
