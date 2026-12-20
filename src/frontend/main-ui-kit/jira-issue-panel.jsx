import React, { useEffect, useState } from "react";
import ForgeReconciler, { Heading, SectionMessage, Spinner, Stack, Text } from "@forge/react";
import { invoke as bridgeInvoke } from "@forge/bridge";

const invoke = (key, payload) => Promise.race([
  bridgeInvoke(key, payload),
  new Promise((_, reject) => setTimeout(
    () => reject(new Error(`Timed out waiting for "${key}".`)), 15000)),
]);

const App = () => {
  const [boot, setBoot] = useState(null);
  const [view, setView] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    (async () => {
      try {
        const b = await invoke("getBootstrap");
        setBoot(b);
        if (b?.changes?.length) setView(await invoke("trace", { changeId: b.changes[0].id }));
      } catch (e) { setError(String(e.message || e)); }
    })();
  }, []);
  if (error) return (
    <Stack space="space.100">
      <Heading as="h3">Allergen Ripple</Heading>
      <SectionMessage appearance="error" title="Could not load"><Text>{error}</Text></SectionMessage>
    </Stack>
  );
  if (!boot || !view) return <Stack space="space.100"><Heading as="h3">Allergen Ripple</Heading><Spinner /></Stack>;
  const c = view.counts;
  return (
    <Stack space="space.100">
      <Heading as="h3">Allergen Ripple</Heading>
      <Text>{`${view.change.ingredientName} ${view.change.toVersion} adds ${view.change.addedAllergen}: ${c.dishes} dishes, ${c.locations} locations, ${c.staleSurfaces} stale surfaces, ${c.unacknowledgedLocations} locations not yet acknowledged.`}</Text>
      <Text>Open Allergen Ripple from the Jira Apps menu to trace changes, create fix tasks and publish the allergen brief.</Text>
    </Stack>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
