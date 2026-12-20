# Allergen Ripple — demo script (<5 min, payoff in first 30s)

**0:00–0:30 — The problem + hero click.** "A supplier reformulates the spicy
mayo. The new version contains egg. But menus, allergen cards, delivery apps
and staff training at six locations still describe the old recipe." Open
Allergen Ripple in Jira; hero change preselected. Point at the counts:
4 dishes, 6 locations, 20 dish-location combos, 21 stale surfaces.

**0:30–1:30 — Walk the matrix.** Which dishes, which locations, which surfaces
still lie. Note Airport has no delivery listing; Suburb South only serves two
of the dishes — the trace knows the difference.

**1:30–2:30 — Create the fix tasks.** Pick the project, Create location tasks,
confirm. Seven tasks appear. Open one: exact checklist of dishes and surfaces
for that location. Click create again: zero duplicates.

**2:30–3:15 — Publish the brief.** Publish allergen brief to Confluence, open
the page: what changed, added allergen, affected table, task links.

**3:15–4:00 — Judge-proof.** Switch to Satay sauce (adds peanut): counts
recompute live — 2 dishes, 9 combos. Acknowledge a location: unacknowledged
count drops.

**4:00–4:35 — Ask Rovo.** Open Rovo Chat, pick the Allergen Ripple Assistant,
ask "What does the spicy mayo change affect?" It calls the same deterministic
engine and reports the exact counts — 4 dishes, 6 locations, 21 stale
surfaces — no invented numbers. (Same read-only tools are exposed via
`rovo:mcp`.)

**4:35–4:55 — Why it matters.** Allergen accuracy is regulated and
safety-critical; chains still chase supplier swaps with spreadsheets and group
chat. Allergen Ripple turns one change into traced impact, owned tasks, a
published brief and an acknowledgement loop — inside Jira and Confluence.
Category: Specialized Industries. End on the matrix.
