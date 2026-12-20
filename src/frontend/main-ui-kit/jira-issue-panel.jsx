import React, { useEffect, useState } from "react";
import ForgeReconciler, { Heading, Spinner, Stack, Text } from "@forge/react";
import { invoke } from "@forge/bridge";

const App = () => {
  const [boot, setBoot] = useState(null);
  const [view, setView] = useState(null);
  useEffect(() => {
    (async () => {
      const b = await invoke("getBootstrap").catch(() => null);
      setBoot(b);
      if (b?.changes?.length) {
        setView(await invoke("trace", { changeId: b.changes[0].id }).catch(() => null));
      }
    })();
  }, []);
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
