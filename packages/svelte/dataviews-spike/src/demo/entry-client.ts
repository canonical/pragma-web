import {
  createDataViewsProvider,
  createPlatformLocation,
} from "@canonical/dataviews-core";
import { createBrowserAdapter } from "@canonical/router-core";
import { hydrate } from "svelte";
import App from "./App.svelte";
import { blocks } from "./collection.js";
import createPageSource, { type Handoff } from "./createPageSource.js";
import "./styles.css";

const handoff = JSON.parse(
  document.getElementById("handoff")?.textContent ?? "",
) as Handoff;
const provider = createDataViewsProvider({
  collection: blocks,
  source: createPageSource(handoff),
  location: createPlatformLocation(createBrowserAdapter()),
  snapshot: handoff.snapshot as never,
  facets: ["kind", "tier"],
});
// Reads the page the server drew within this call; nothing is requested.
provider.refresh();
hydrate(App, {
  target: document.getElementById("app") as HTMLElement,
  props: {
    provider,
    control: location.pathname === "/field" ? "field" : "checkboxes",
  },
});
document.documentElement.dataset["hydrated"] = "";
