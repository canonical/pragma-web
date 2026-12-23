import {
  createDataViewsProvider,
  createLoadedSource,
  createWindowNavigation,
  encodeQuery,
  type LoadedAnswer,
  type SourceCapabilities,
  type SourcePage,
} from "@canonical/dataviews-core";
import { hydrate } from "svelte";
import App from "./App.svelte";
import { type Block, blocks } from "./collection.js";
import "./styles.css";

/** What the server hands the client beside the markup. Plain JSON. */
type Handoff = {
  readonly capabilities: SourceCapabilities;
  readonly loaded: LoadedAnswer<Block>;
};

const handoff = JSON.parse(
  document.getElementById("handoff")?.textContent ?? "",
) as Handoff;
const source = createLoadedSource(handoff);
const provider = createDataViewsProvider({
  collection: blocks,
  source,
  navigation: createWindowNavigation(),
  facets: ["kind", "tier"],
});
const { query } = provider.store;
const spell = (): string => {
  const { slice, window } = query.state.get();
  return encodeQuery({ schema: blocks.schema, slice, window }).toString();
};
let asked = spell();
let aborter = new AbortController();
query.state.subscribe(async () => {
  const key = spell();
  if (key === asked) return;
  asked = key;
  aborter.abort();
  aborter = new AbortController();
  const { signal } = aborter;
  const { slice, window } = query.state.get();
  try {
    const response = await fetch(`/api/blocks?${key}`, { signal });
    const page = (await response.json()) as SourcePage<Block>;
    source.accept({ query: { slice, window }, page });
  } catch (error) {
    if (!signal.aborted) {
      source.accept({ query: { slice, window }, failure: String(error) });
    }
  }
});
hydrate(App, {
  target: document.getElementById("app") as HTMLElement,
  props: { provider },
});
document.documentElement.dataset["hydrated"] = "";
