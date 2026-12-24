/** What one story's code sample is spelled from. */
type ConsumerCode = {
  /** What the sample imports from the package, beside the parts it places. */
  readonly parts: readonly string[];
  /** The columns' module, as the application declares them. */
  readonly columns: string;
  /**
   * The collection's own declaration, where the story is not over the
   * machines' module's: it then stands in the columns' module.
   */
  readonly collection?: string | undefined;
  /** The source, as source text; the machines over a local array by default. */
  readonly source?: string | undefined;
  /** The fields whose facets the provider asks for. */
  readonly facets?: readonly string[] | undefined;
  /** Functions from `@canonical/dataviews-core` the script uses besides. */
  readonly core?: readonly string[] | undefined;
  /** Further import lines of the script. */
  readonly imports?: string | undefined;
  /** The provider's navigation adapter, as source text. */
  readonly navigation?: string | undefined;
  /** The script's own declarations, after the provider. */
  readonly declarations?: string | undefined;
  /** The query the provider starts from, as the URL spells it. */
  readonly query?: string | undefined;
  /** Commands issued once the provider is built. */
  readonly prepare?: string | undefined;
  /** Gives the provider the browser's store, as `views` and `persistor`. */
  readonly store?: boolean | undefined;
  /** The sample's other modules and components, each a file of its own. */
  readonly files?: string | undefined;
  /** The markup, as the application writes it. */
  readonly markup: string;
};

/** The application's store, declared once beside the collection. */
const VIEW_STORE = `// One store for each collection, for as long as the application runs,
// serving the saved views and the viewer's arrangement alike. On a server
// \`globalThis.indexedDB\` is undefined and nothing reads it: the store is
// first read when the provider is first observed, in the browser.
const store = createIndexedDBViewStore({
  indexedDB: globalThis.indexedDB,
  database: "operations-console-views",
  collection: "machines",
  partition: null,
});`;

/** The parts a sample's markup places, which its script imports. */
const PLACED_PART = /<(DataViews[A-Z]\w*|DataTableSettingsMenu)\b/g;

const indent = (text: string): string =>
  text
    .split("\n")
    .map((line) => (line === "" ? line : `  ${line}`))
    .join("\n");

/**
 * Spell one story's code as an application would write it in Svelte: the
 * columns in a module of their own, then a component that builds its provider
 * once and places the parts.
 *
 * The sample is a parameter of its own, which the preview shows as the story's
 * source. It cannot stand in `parameters.docs`: Storybook puts the comment
 * above a story there, in place of any `docs` the story was given.
 *
 * @param code - The sample's columns, provider set-up and markup.
 * @returns The story's `parameters`, with the sample.
 */
export default function showConsumerCode({
  parts,
  columns,
  collection,
  source = `createArraySource({
    rows: machines,
    collection: machineCollection,
    searchFields: ["name", "owner"],
  })`,
  facets,
  core = [],
  imports,
  navigation,
  declarations,
  query,
  prepare,
  store = false,
  files,
  markup,
}: ConsumerCode) {
  const placed = [...markup.matchAll(PLACED_PART)].map(([, name = ""]) => name);
  const imported = [...new Set([...parts, ...placed])]
    .filter((name) => name !== "createColumns")
    .sort();
  // A provider runs its source's actions only through a runner.
  const acts = source.includes("runAction:");
  const provider = `const provider = createDataViewsProvider({
  collection: machineCollection,
  source: ${source},${acts ? "\n  actions: createActionRunner," : ""}${navigation === undefined ? "" : `\n  navigation: ${navigation},`}${query === undefined ? "" : `\n  initialState: { query: ${JSON.stringify(query)} },`}${facets === undefined ? "" : `\n  facets: ${JSON.stringify(facets)},`}${store ? "\n  views: createSavedViews(store),\n  persistor: store," : ""}
});`;
  const script = [
    store ? VIEW_STORE : undefined,
    provider,
    prepare,
    declarations,
  ]
    .filter(Boolean)
    .join("\n");
  // The script imports what it names: a source of its own needs neither the
  // local rows nor what reads them.
  const local = /\bmachines\b/.test(script);
  return {
    consumerCode: `// columns.ts
import { createColumns } from "@canonical/dataviews-svelte";
${collection === undefined ? 'import { machineCollection } from "./machines.js";' : `import { createCollection } from "@canonical/dataviews-core";\nimport type { Machine } from "./machines.js";\n\n${collection}`}

${columns}
${files === undefined ? "" : `\n${files}\n`}
<!-- Machines.svelte -->
<script lang="ts">
  import {
${[...(script.includes("createArraySource(") ? ["createArraySource"] : []), "createDataViewsProvider", ...(store ? ["createSavedViews"] : []), ...(acts ? ["createActionRunner"] : []), ...core].map((name) => `    ${name},`).join("\n")}
  } from "@canonical/dataviews-core";${store ? '\n  import { createIndexedDBViewStore } from "@canonical/dataviews-core/indexeddb";' : ""}
  import { ${imported.join(", ")} } from "@canonical/dataviews-svelte";
  import { columns${collection === undefined ? "" : ", machineCollection"} } from "./columns.js";${collection !== undefined && !local ? "" : `\n  import { ${[...(collection === undefined ? ["machineCollection"] : []), ...(local ? ["machines"] : [])].join(", ")} } from "./machines.js";`}${imports === undefined ? "" : `\n${indent(imports)}`}

  // Built once, and kept out of $state: the parts observe it, which starts
  // its source and ports.
${indent(script)}
</script>

${markup}`,
  };
}
