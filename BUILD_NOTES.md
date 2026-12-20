# Build notes — Allergen Ripple

## Identity / deployment (verified 2026-12-20 evening PKT)
- App name: allergen-ripple (Allergen Ripple)
- App ID: b4eb5db7-bda9-47a1-8396-1017c37a7b08
  (ari:cloud:ecosystem::app/b4eb5db7-bda9-47a1-8396-1017c37a7b08)
- Developer Console: https://developer.atlassian.com/console/myapps/b4eb5db7-bda9-47a1-8396-1017c37a7b08
- Demo site: https://one-atlas-t5k4o.atlassian.net
- App page (Jira): https://one-atlas-t5k4o.atlassian.net/jira/apps/b4eb5db7-bda9-47a1-8396-1017c37a7b08/3f1ac11e-5f36-4e30-9d53-d195893ef5e1
- Deployed: development environment, version 2.2.0 ("✔ Deployed", lint clean).
  v2.2.0 (2026-12-20 ~20:52 PKT) adds Rovo agent + rovo:mcp bonus surface
  (below); v2.1.0 was the browser-verified core.
- Installed: Jira ✔ and Confluence ✔ on the demo site, both "Up-to-date"
  (forge install list, 2026-12-20)
- Installation/sharing link for judges: NOT yet generated. Enable sharing in
  Developer Console → app → Distribution, copy the installation link into
  DEVPOST_SUBMISSION.md. Judges must install into both Jira and Confluence.

## Validation results (exact)
- `npm test`: 7/7 pass (change A maths 4/6/20/21/7, change B recompute,
  acknowledgement counts, CSV import model, task plan, brief HTML escaping).
- `forge lint` (inside deploy): first run failed with 2 scope errors —
  GET /spaces needs read:space:confluence, POST /pages needs
  write:page:confluence. Fixed manifest; second deploy: "No issues found."
- Scopes shipped: storage:app, read:jira-work, write:jira-work,
  read:space:confluence, write:page:confluence.
- FIX 2026-12-20 ~20:48 PKT: live UI spun forever. forge logs root cause:
  "TypeError: out_namespaceObject is not a constructor" at
  src/resolvers/allergen.js:9 (new Resolver()) — CJS/ESM default-import
  interop under "type": "module". Fixed by unwrapping .default for
  @forge/resolver/@forge/api; frontend now has 15s invoke timeout + visible
  error state (boot failure previously unreachable behind the spinner).
  Redeployed v2.1.0; installs show Up-to-date (minor, no scope change).
  Needs browser re-verification.
- NOT yet verified: live UI load/click-through in browser (needs Taha/parent
  browser session on the demo site), real task creation + brief publish
  end-to-end, clean-install as a judge would do it.

## Environment quirks (for whoever rebuilds)
- Forge CLI 16.2.0 at ../.forge-cli/node_modules/.bin/forge; must run with
  HOME=/tmp/forge-home XDG_CONFIG_HOME=/tmp/forge-home/.config and
  TMPDIR=<workspace>/.tmp (/tmp is a 512MB tmpfs and fills up: ENOSPC).
- Use absolute paths after overriding HOME (~ expands into the fake HOME).
- forge lint/deploy lint step is slow (minutes) on this network; be patient,
  do not kill it early.
- App scaffolded with `forge create --preset jira-global-page-issue-panel`
  (developer space Breakdown5), then merged with the pre-tested core engine.

## Scope decisions
- Rovo agent / rovo:mcp: BUILT + DEPLOYED v2.2.0 (2026-12-20). Modules:
  rovo:agent (allergen-ripple-agent, "Allergen Ripple Assistant", prompt
  forbids invented counts), rovo:mcp (allergen-ripple-mcp), action x2
  (trace_ingredient_change, list_unacknowledged_locations; GET, read-only,
  no task creation via agent/MCP), function x2 (src/rovo-actions.js ->
  pure src/rovo-tools.js over computeRipple + same KVS state key).
  app.rovo metadata added (tag allergen; required with rovo:mcp).
  Syntax verified against official docs (rovo-agent / rovo-mcp / manifest
  #rovo pages, fetched 2026-12-20). Lint fixes en route: function keys
  <=23 chars, action descriptions <=255 chars. Final lint: No issues found.
  Tests 10/10 (3 new tool tests). NO scope change; forge install list after
  deploy: Jira + Confluence both v2 Up-to-date, no reinstall needed.
  NOT yet live-verified in Rovo Chat / Rovo Studio (needs browser session
  with Rovo on the demo site) — do that before claiming in the video;
  Devpost bonus section updated with judge test instructions.
- Cut as planned: Teamwork Graph, Marketplace, admin settings, graph polish.

## Remaining steps
1. Browser-verify on demo site: open app page, trace both changes, create
   tasks in a demo project, publish brief, acknowledge a location, reset.
2. Generate installation (sharing) link in Developer Console; test clean
   install path; paste link into DEVPOST_SUBMISSION.md + README if needed.
3. Taha approval: push repo to GitHub (Breakdown-10), record <5 min demo
   (DEMO_SCRIPT.md), upload public YouTube, fill Devpost brackets, submit
   Tue 22 Dec daytime PKT (deadline Wed 23 Dec 01:00 PKT).
4. After submit: revoke the `codegeist` Atlassian API token.
