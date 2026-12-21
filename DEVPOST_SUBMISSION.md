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
- **Installation link:** https://developer.atlassian.com/console/install/b4eb5db7-bda9-47a1-8396-1017c37a7b08?signature=AYABeNWNmyYsR6kFYsBLgXQhX%2BAAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBCiuu2cuIG2HMpoReO6JPhAAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDMcpW8WvHJcvLxwtCAIBEIA7%2FUsFZ272hgwAkk%2BUQNyyFsupBtyorPB9MYmd0hyg7cEJfwCyZ36khYhq3n5jTGavb8XDtuG44H4JjZ0AB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgHaUcQs%2FaBN790WxkSSnqsGAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMW3mh5ggA51dA0dyCAgEQgDv2u%2F7R4te0C%2FmtoH4THp7vwLk372Hk5csYO%2BG%2BysKZBJiK4H7ZJBJM3KhD%2BFsqnbgHu0OlsdgPaeotyQAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEASzT9OE4sETC5EYzz%2FEcw38AAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAyxBYUSoQLy6BvLHewCARCAO%2BSXtpRx%2BkcCgzwNYHcVC2UFsmlrBmtp%2Brd8uDCcmG%2Bupcf31vMtpJwpj3NunuxNmiJ83l%2BH3q5Qq4G2AgAAAAAMAAAQAAAAAAAAAAAAAAAAAHGFgJ94pP6gsGHpYJs2%2BrT%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADKhellzQhu7N1to2LJZXqhbI7ICDaMG0%2B8RZaxgmEPcXxl4iWikZJy5u4%2Byjxx7%2FW%2FoM10mg42399mOX%2BQsd8yJWOo%3D&product=confluence&product=jira
- **Developer Console App ID:** b4eb5db7-bda9-47a1-8396-1017c37a7b08
- **Demo video (public YouTube, <5 min):** https://youtu.be/IvUS7JZ-zXk
- **GitHub repo:** https://github.com/Breakdown-10/allergen-ripple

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
Cross-product scopes (the Confluence brief needs its own read/write page
scopes on top of Jira's), idempotent task creation so a second click can never
duplicate a location's fix list, and a Forge resolver that initially crashed
on CommonJS/ESM default-import interop — found from Forge logs, fixed by
defensively unwrapping the imports and giving the UI a visible timeout/error
state instead of an endless spinner.

## Accomplishments
A complete loop in one app: trace → owned tasks → published brief →
acknowledgement tracking, with a zero-setup seeded demo judges can run in
under a minute.

## What we learned
Safety data should never be model-guessed: a deterministic, unit-tested
engine with an agent that is only allowed to report its exact outputs is both
safer and more convincing. And a seeded, zero-setup demo that recomputes live
on a second change proves more than any architecture diagram.

## What's next
Live supplier/menu system sync instead of CSV, Teamwork Graph ingestion so
Rovo can answer "what does this ingredient change touch?", delivery-platform
listing updates, and per-location surface owners.

## Testing instructions
Install into both Jira and Confluence on the same site, open Allergen Ripple
from the Jira Apps menu, run the seeded spicy-mayo change, create tasks,
publish the brief, then try the satay change and the CSV import.
App ID: b4eb5db7-bda9-47a1-8396-1017c37a7b08. Installation link: https://developer.atlassian.com/console/install/b4eb5db7-bda9-47a1-8396-1017c37a7b08?signature=AYABeNWNmyYsR6kFYsBLgXQhX%2BAAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBCiuu2cuIG2HMpoReO6JPhAAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDMcpW8WvHJcvLxwtCAIBEIA7%2FUsFZ272hgwAkk%2BUQNyyFsupBtyorPB9MYmd0hyg7cEJfwCyZ36khYhq3n5jTGavb8XDtuG44H4JjZ0AB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgHaUcQs%2FaBN790WxkSSnqsGAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMW3mh5ggA51dA0dyCAgEQgDv2u%2F7R4te0C%2FmtoH4THp7vwLk372Hk5csYO%2BG%2BysKZBJiK4H7ZJBJM3KhD%2BFsqnbgHu0OlsdgPaeotyQAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEASzT9OE4sETC5EYzz%2FEcw38AAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAyxBYUSoQLy6BvLHewCARCAO%2BSXtpRx%2BkcCgzwNYHcVC2UFsmlrBmtp%2Brd8uDCcmG%2Bupcf31vMtpJwpj3NunuxNmiJ83l%2BH3q5Qq4G2AgAAAAAMAAAQAAAAAAAAAAAAAAAAAHGFgJ94pP6gsGHpYJs2%2BrT%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADKhellzQhu7N1to2LJZXqhbI7ICDaMG0%2B8RZaxgmEPcXxl4iWikZJy5u4%2Byjxx7%2FW%2FoM10mg42399mOX%2BQsd8yJWOo%3D&product=confluence&product=jira
