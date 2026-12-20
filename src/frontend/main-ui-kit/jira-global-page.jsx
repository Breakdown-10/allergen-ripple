import React, { useEffect, useState } from "react";
import ForgeReconciler, {
  Badge, Box, Button, ButtonGroup, DynamicTable, Heading, Inline, Lozenge,
  SectionMessage, Select, Spinner, Stack, Text, TextArea, Textfield,
} from "@forge/react";
import { invoke as bridgeInvoke } from "@forge/bridge";

// Never spin forever: every backend call times out into a visible error.
const invoke = (key, payload) => Promise.race([
  bridgeInvoke(key, payload),
  new Promise((_, reject) => setTimeout(
    () => reject(new Error(`Timed out waiting for "${key}". Check the app is installed in both Jira and Confluence, then reload.`)), 15000)),
]);

const App = () => {
  const [boot, setBoot] = useState(null);
  const [changeId, setChangeId] = useState(null);
  const [view, setView] = useState(null);
  const [projects, setProjects] = useState([]);
  const [projectKey, setProjectKey] = useState(null);
  const [confirmTasks, setConfirmTasks] = useState(false);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [csv, setCsv] = useState("");
  const [csvIngredient, setCsvIngredient] = useState("");
  const [csvAllergen, setCsvAllergen] = useState("");
  const [showImport, setShowImport] = useState(false);

  const run = async (label, fn) => {
    setBusy(label); setError("");
    try { return await fn(); }
    catch (e) { setError(String(e.message || e)); return null; }
    finally { setBusy(""); }
  };
  const load = async (id) => {
    const v = await run("trace", () => invoke("trace", { changeId: id }));
    if (v) { setView(v); setChangeId(id); setConfirmTasks(false); }
  };

  useEffect(() => {
    (async () => {
      const b = await run("boot", () => invoke("getBootstrap"));
      if (b) { setBoot(b); if (b.changes.length) await load(b.changes[0].id); }
      const p = await invoke("getProjects").catch(() => []);
      setProjects(p || []);
      if (p && p.length) setProjectKey(p[0].key);
    })();
  }, []);

  if (!boot) return (
    <Stack space="space.100">
      {error
        ? <SectionMessage appearance="error" title="Allergen Ripple could not load">
            <Text>{error}</Text>
            <Text>Reload the page to retry. If it persists, confirm the app is installed in both Jira and Confluence on this site.</Text>
          </SectionMessage>
        : <><Spinner /><Text>Loading allergen data…</Text></>}
    </Stack>
  );
  const c = view?.counts;
  const dishName = (id) => view.affectedDishes.find((d) => d.id === id)?.name || id;

  return (
    <Stack space="space.200">
      <Text>
        One supplier swap. Every dish, location and menu it touches — traced in one click, fixed with Jira tasks.
        {boot.synthetic ? " Seeded demo: fictional chain “North Fork Kitchen” (synthetic data)." : " Showing your imported data."}
      </Text>
      {error ? <SectionMessage appearance="error" title="Something failed"><Text>{error}</Text></SectionMessage> : null}
      {notice ? <SectionMessage appearance="success" title="Done"><Text>{notice}</Text></SectionMessage> : null}

      <Heading as="h2">1. Pick an ingredient change</Heading>
      <ButtonGroup>
        {boot.changes.map((ch) => (
          <Button key={ch.id} appearance={ch.id === changeId ? "primary" : "default"} onClick={() => load(ch.id)}>
            {`${ch.ingredientName} ${ch.fromVersion} → ${ch.toVersion} (adds ${ch.addedAllergen})`}
          </Button>
        ))}
      </ButtonGroup>

      {view ? (
        <Stack space="space.200">
          <SectionMessage appearance="warning" title={`Added allergen: ${view.change.addedAllergen}`}>
            <Text>{view.change.summary}</Text>
          </SectionMessage>
          <Inline space="space.200">
            <Box><Heading as="h2">{String(c.dishes)}</Heading><Text>affected dishes</Text></Box>
            <Box><Heading as="h2">{String(c.locations)}</Heading><Text>locations</Text></Box>
            <Box><Heading as="h2">{String(c.dishLocationCombos)}</Heading><Text>dish-location combos</Text></Box>
            <Box><Heading as="h2">{String(c.staleSurfaces)}</Heading><Text>stale surfaces</Text></Box>
            <Box><Heading as="h2">{String(c.unacknowledgedLocations)}</Heading><Text>not yet acknowledged</Text></Box>
          </Inline>

          <Heading as="h2">Where it ripples</Heading>
          <DynamicTable
            head={{ cells: [
              { key: "loc", content: "Location" },
              { key: "dishes", content: "Affected dishes" },
              { key: "surfaces", content: "Stale surfaces" },
              { key: "status", content: "Status" },
              { key: "ack", content: "Acknowledge" },
            ] }}
            rows={view.locations.map((loc) => ({
              key: loc.id,
              cells: [
                { key: "loc", content: loc.name },
                { key: "dishes", content: loc.affectedDishIds.map(dishName).join(", ") },
                { key: "surfaces", content: loc.staleSurfaceLabels.join(", ") },
                { key: "status", content: loc.acknowledged
                  ? <Lozenge appearance="success">Acknowledged</Lozenge>
                  : <Lozenge appearance="removed">Stale</Lozenge> },
                { key: "ack", content: (
                  <Button appearance="subtle" isDisabled={!!busy} onClick={async () => {
                    const v = await run("ack", () => invoke("acknowledge", {
                      changeId, locationId: loc.id, acknowledged: !loc.acknowledged }));
                    if (v) setView(v);
                  }}>{loc.acknowledged ? "Undo" : "Confirm fixed"}</Button>) },
              ],
            }))}
          />

          <Heading as="h2">2. Create the fix tasks in Jira</Heading>
          <Text>{`Creates ${c.tasksToCreate} tasks (${c.locations} locations + HQ verification), each with its exact checklist. Re-clicking never duplicates.`}</Text>
          <Inline space="space.100" alignBlock="center">
            <Select placeholder="Jira project"
              options={projects.map((p) => ({ label: `${p.key} — ${p.name}`, value: p.key }))}
              value={projectKey ? { label: projectKey, value: projectKey } : null}
              onChange={(opt) => setProjectKey(opt?.value)} />
            {!confirmTasks ? (
              <Button appearance="primary" isDisabled={!projectKey || !!busy} onClick={() => setConfirmTasks(true)}>
                Create location tasks
              </Button>
            ) : (
              <ButtonGroup>
                <Button appearance="primary" isDisabled={!!busy} onClick={async () => {
                  const r = await run("tasks", () => invoke("createTasks", { changeId, projectKey }));
                  if (r) {
                    setView(r.view); setConfirmTasks(false);
                    setNotice(`Created ${r.created.length} task(s)${r.skipped.length ? `, ${r.skipped.length} already existed` : ""}: ${[...r.created, ...r.skipped].map((t) => t.key).join(", ")}`);
                  }
                }}>{busy === "tasks" ? "Creating…" : `Confirm: create ${c.tasksToCreate} tasks in ${projectKey}`}</Button>
                <Button onClick={() => setConfirmTasks(false)}>Cancel</Button>
              </ButtonGroup>
            )}
          </Inline>
          {view.tasks.some((t) => t.created)
            ? <Text>{`Tasks: ${view.tasks.filter((t) => t.created).map((t) => t.created.key).join(", ")}`}</Text> : null}

          <Heading as="h2">3. Publish the corrected allergen brief</Heading>
          {view.brief
            ? <Text>{`Brief published: “${view.brief.title}” in Confluence space ${view.brief.spaceKey}.`}</Text>
            : (
              <Button appearance="primary" isDisabled={!!busy} onClick={async () => {
                const r = await run("brief", () => invoke("publishBrief", { changeId }));
                if (r) { setView(r.view); setNotice(`Allergen brief published to Confluence: “${r.brief.title}”`); }
              }}>{busy === "brief" ? "Publishing…" : "Publish allergen brief to Confluence"}</Button>
            )}
        </Stack>
      ) : <Spinner />}

      <Heading as="h2">Use your own data</Heading>
      <ButtonGroup>
        <Button onClick={() => setShowImport(!showImport)}>{showImport ? "Hide CSV import" : "Import CSV"}</Button>
        <Button isDisabled={!!busy} onClick={async () => {
          await run("reset", () => invoke("resetDemo"));
          const b = await invoke("getBootstrap"); setBoot(b);
          setNotice("Demo reset to the seeded North Fork Kitchen data.");
          if (b.changes.length) await load(b.changes[0].id);
        }}>Reset demo</Button>
      </ButtonGroup>
      {showImport ? (
        <Stack space="space.100">
          <Text>One row per dish / location / surface: dish,ingredient,location,surface</Text>
          <TextArea value={csv} onChange={(e) => setCsv(e.target.value)}
            placeholder={"Tomato Soup,cream,Downtown,printed-menu\nTomato Soup,cream,Airport,allergen-card"} />
          <Inline space="space.100">
            <Textfield value={csvIngredient} onChange={(e) => setCsvIngredient(e.target.value)} placeholder="Changed ingredient (e.g. cream)" />
            <Textfield value={csvAllergen} onChange={(e) => setCsvAllergen(e.target.value)} placeholder="Added allergen (e.g. milk)" />
          </Inline>
          <Button appearance="primary" isDisabled={!!busy || !csv.trim()} onClick={async () => {
            const r = await run("import", () => invoke("importCsv", { csv, ingredient: csvIngredient, allergen: csvAllergen }));
            if (r) {
              const b = await invoke("getBootstrap"); setBoot(b); setShowImport(false);
              setNotice("Imported. Pick the ingredient change above to trace it.");
              if (b.changes.length) await load(b.changes[0].id);
            }
          }}>Import and trace</Button>
        </Stack>
      ) : null}
      <Text><Badge>Codegeist 2026</Badge> Deterministic trace — every count is computed from the dish × location × surface model, never hardcoded.</Text>
    </Stack>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
