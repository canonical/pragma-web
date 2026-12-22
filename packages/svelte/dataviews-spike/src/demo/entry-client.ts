import {
  createDataViewsProvider,
  createPlatformLocation,
} from "@canonical/dataviews-core";
import { createHistoryAdapter } from "@canonical/router-core";
import { hydrate } from "svelte";
import App from "./App.svelte";
import { blocks } from "./collection.js";
import createPageSource, { type Handoff } from "./createPageSource.js";
import "./styles.css";

const handoff = JSON.parse(
  document.getElementById("handoff")?.textContent ?? "",
) as Handoff;
// Not createBrowserAdapter: over the Navigation API it notifies before the
// address moves, and createPlatformLocation reads the address again rather
// than taking the one it is handed, so Back shows the page being left.
const source = createPageSource(handoff);
const { coldSource } = window as { coldSource?: boolean };
const provider = createDataViewsProvider({
  collection: blocks,
  // A test asks for a source that cannot answer within a call, as
  // createQuerySource cannot today, to see what hydration then does.
  source: coldSource
    ? { capabilities: source.capabilities, execute: source.execute }
    : source,
  location: createPlatformLocation(createHistoryAdapter()),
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
