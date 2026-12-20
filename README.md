# Allergen Ripple

**One supplier swap. Every dish, location and menu it touches — traced in one click, fixed with Jira tasks.**

Built for Atlassian Codegeist 2026 (Apps for Specialized Industries).

When a supplier reformulates an ingredient, allergen information goes stale in a
dozen places at once: printed menus, allergen cards, delivery-app listings, staff
training. Allergen Ripple traces one ingredient change through recipes to dishes,
locations and every customer/staff surface, flags what is stale, creates a Jira
task per location with its exact checklist, publishes a corrected allergen brief
to Confluence, and tracks which locations have acknowledged the fix.

## Judge testing instructions

1. Install the app from the [installation link](https://developer.atlassian.com/console/install/b4eb5db7-bda9-47a1-8396-1017c37a7b08?signature=AYABeNWNmyYsR6kFYsBLgXQhX%2BAAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBCiuu2cuIG2HMpoReO6JPhAAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDMcpW8WvHJcvLxwtCAIBEIA7%2FUsFZ272hgwAkk%2BUQNyyFsupBtyorPB9MYmd0hyg7cEJfwCyZ36khYhq3n5jTGavb8XDtuG44H4JjZ0AB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgHaUcQs%2FaBN790WxkSSnqsGAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMW3mh5ggA51dA0dyCAgEQgDv2u%2F7R4te0C%2FmtoH4THp7vwLk372Hk5csYO%2BG%2BysKZBJiK4H7ZJBJM3KhD%2BFsqnbgHu0OlsdgPaeotyQAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEASzT9OE4sETC5EYzz%2FEcw38AAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAyxBYUSoQLy6BvLHewCARCAO%2BSXtpRx%2BkcCgzwNYHcVC2UFsmlrBmtp%2Brd8uDCcmG%2Bupcf31vMtpJwpj3NunuxNmiJ83l%2BH3q5Qq4G2AgAAAAAMAAAQAAAAAAAAAAAAAAAAAHGFgJ94pP6gsGHpYJs2%2BrT%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADKhellzQhu7N1to2LJZXqhbI7ICDaMG0%2B8RZaxgmEPcXxl4iWikZJy5u4%2Byjxx7%2FW%2FoM10mg42399mOX%2BQsd8yJWOo%3D&product=confluence&product=jira)
   (install into **both Jira and Confluence** on the same site — the brief is
   published to Confluence).
2. Open **Allergen Ripple** from the Jira Apps menu. No setup needed: the seeded
   demo (fictional chain "North Fork Kitchen", synthetic data) loads immediately.
3. The hero change is preselected: **Spicy mayo v1 → v2 (adds egg)**. You should
   see 4 affected dishes, 6 locations, 20 dish-location combinations and
   21 stale surfaces — every count computed live from the model.
4. Pick a Jira project, click **Create location tasks**, confirm. Seven tasks
   are created (6 locations + HQ verification), each with its own checklist.
   Click again: no duplicates (idempotent).
5. Click **Publish allergen brief to Confluence** and open the generated page.
6. Prove it is not one hardcoded path: switch to **Satay sauce v1 → v2 (adds
   peanut)** — counts recompute (2 dishes, 9 dish-location combinations).
7. Click **Confirm fixed** on a location: the unacknowledged count drops.
8. Optional: open **Rovo Chat**, pick the **Allergen Ripple Assistant** and
   ask "What does the spicy mayo change affect?" — it reports the engine's
   exact counts via read-only tools (also exposed via `rovo:mcp`).
9. Optional: **Import CSV** with your own rows
   (`dish,ingredient,location,surface`) and trace your own change.
   **Reset demo** restores the seeded data.

## How it works

- Forge app, UI Kit: `jira:globalPage` + `jira:issuePanel`.
- Deterministic ripple engine (`src/ripple.js`, no Forge dependencies,
  unit-tested with `npm test`): ingredient → dishes → locations → surfaces.
- Resolver (`src/resolvers/allergen.js`): Jira issue creation via REST v3
  (`write:jira-work`), Confluence page creation via REST v2
  (`read:space:confluence`, `write:page:confluence`), acknowledgement/task/brief state in Forge KVS
  (`storage:app`). All product calls run `asUser()`.
- Task creation is confirm-first in the UI and idempotent per
  change + location, persisted in KVS.

## Develop

```bash
npm install
npm test
forge deploy -e development
forge install --demo-site -p Jira -e development
forge install --demo-site -p Confluence -e development
```

## Honest limitations

- Seeded data is synthetic; real chains would sync supplier/menu systems
  (CSV import is the bridge provided here).
- The brief publishes to the first global Confluence space found.
- Allergen data is only as good as the model/import — this is a rollout and
  traceability tool, not a source of allergen truth.

MIT licensed.
