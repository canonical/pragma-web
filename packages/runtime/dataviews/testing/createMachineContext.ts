import { createCollection } from "../src/lib/collection/index.js";
import { resolveLabels } from "../src/lib/labels/index.js";
import { resolveMessages } from "../src/lib/messages/index.js";
import { createMemoryNavigation } from "../src/lib/navigation/index.js";
import { createDataViewsProvider } from "../src/lib/provider/index.js";
import { createArraySource } from "../src/lib/source/index.js";
import readId from "./readId.js";

const machines = createCollection({
  identify: readId,
  fields: [
    { field: "status", kind: "choices", options: ["failed", "ready", "new"] },
    { field: "name", kind: "text" },
    { field: "cores", kind: "number" },
  ],
});

const ROWS = [
  { id: "m0", status: "failed", name: "alpha", cores: 1 },
  { id: "m1", status: "ready", name: "beta", cores: 2 },
];

/**
 * What a machine is created over: a provider of two machines at a query, and
 * an announcer that keeps what it is told.
 *
 * @param params - The query the page opens at.
 * @returns The context, what was said, and how to read the filters.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function createMachineContext(params = "") {
  const provider = createDataViewsProvider({
    collection: machines,
    source: createArraySource({
      collection: machines,
      rows: ROWS,
      searchFields: ["name"],
    }),
    navigation: createMemoryNavigation({ params }),
  });
  provider.observe();
  const said: string[] = [];
  return {
    context: {
      provider,
      messages: resolveMessages({}),
      names: resolveLabels(machines, {}),
      announcer: { announce: (text: string) => void said.push(text) },
    },
    said,
    listFilter: () =>
      provider.store.query.state
        .get()
        .slice.filter.map(({ field, operator, operands }) =>
          [field, operator, ...operands].join(" "),
        ),
  };
}
