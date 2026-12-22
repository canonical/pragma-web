/**
 * What the core of pragma-web#1800 does today at the two gaps the binding
 * meets: an edit before the first observation, and a query source asked for
 * the page it already holds.
 */

import {
  createArraySource,
  createCollection,
  createDataViewsProvider,
  createMemoryNavigation,
  createPage,
  createQuerySource,
  createWindowNavigation,
  type NavigationAdapter,
} from "../.stack/dist/index.js";
import {
  QueryClient,
  QueryObserver,
} from "../.stack/node_modules/@tanstack/query-core/build/modern/index.js";

type Machine = { id: string; name: string; status: string };
const rows: Machine[] = ["a", "b", "c", "d"].map((id, at) => ({
  id,
  name: `m-${id}`,
  status: at % 2 ? "failed" : "running",
}));
const collection = createCollection({
  identify: (row: Machine) => row.id,
  fields: [
    { field: "name", kind: "text" },
    { field: "status", kind: "choices", options: ["running", "failed"] },
  ],
});

const createPlatform = (href: string) => {
  let at = href;
  return {
    getLocation: () => `http://localhost${at}`,
    navigate: (next: string) => {
      at = next;
    },
    subscribe: () => () => {},
  };
};

const edit = (
  name: string,
  navigation: NavigationAdapter | undefined,
): void => {
  const provider = createDataViewsProvider({
    collection,
    source: createArraySource({ collection, rows }),
    ...(navigation === undefined ? {} : { navigation }),
  });
  provider.store.query.setPredicate({
    field: "status",
    operator: "isAny",
    operands: ["failed"],
  });
  const before = provider.store.readSnapshot().query;
  provider.observe();
  const after = provider.store.readSnapshot().query;
  console.log(name.padEnd(30), JSON.stringify({ before, after }));
};

console.log("An edit before the first observe()");
edit("memory, the default", undefined);
edit(
  "memory, carrying a query",
  createMemoryNavigation({ params: "sort=name__asc" }),
);
edit(
  "window, no query",
  createWindowNavigation({ platform: createPlatform("/") }),
);
edit(
  "window, carrying a query",
  createWindowNavigation({ platform: createPlatform("/?sort=name__asc") }),
);

console.log("A query source over a client holding the page");
let fetches = 0;
const client = new QueryClient({
  defaultOptions: { queries: { staleTime: 60_000 } },
});
const capabilities = createArraySource({ collection, rows }).capabilities;
const fetchPage = async () => {
  fetches += 1;
  return createPage({ rows, matched: 4 });
};
// biome-ignore lint/suspicious/noExplicitAny: a probe, reading options back
let held: any = null;
const source = createQuerySource<Machine>({
  capabilities: capabilities,
  queryKey: ["machines"],
  createObserver: ((options: never) => {
    held = options;
    return new QueryObserver(client, options);
  }) as never,
  fetchPage,
});
console.log("readDelivery in the source:", "readDelivery" in source);
const create = () => createDataViewsProvider({ collection, source });
const first = create();
const release = first.observe();
await new Promise((resolve) => setTimeout(resolve, 5));
console.log(
  "after a visit: fetches",
  fetches,
  "rows",
  first.store.answer.state.get().rows.ids,
  JSON.stringify(first.store.answer.state.get().result).slice(0, 300),
);
release();
const second = create();
second.refresh();
console.log(
  "a new provider, unobserved: rows",
  second.store.answer.state.get().rows.ids,
);
// The same port, never subscribed: does it answer without a fetch?
const observer = new QueryObserver(client, held as never);
const { status, data } = observer.getCurrentResult() as {
  status: string;
  data?: unknown;
};
await new Promise((resolve) => setTimeout(resolve, 5));
console.log(
  "an observer never subscribed:",
  status,
  data !== undefined,
  "fetches",
  fetches,
);
const empty = new QueryObserver(client, {
  ...(held as never as object),
  queryKey: ["other"],
} as never);
console.log(
  "over a key the client lacks:",
  (empty.getCurrentResult() as { status: string }).status,
);
await new Promise((resolve) => setTimeout(resolve, 5));
console.log("fetches", fetches);
second.observe();
console.log(
  "observed at last: rows",
  second.store.answer.state.get().rows.ids,
  "fetches",
  fetches,
);
