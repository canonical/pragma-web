/** What one story's code sample is spelled from. */
type ConsumerCode = {
  /** What the sample imports from the package, beside the parts it places. */
  readonly parts: readonly string[];
  /**
   * The columns' module, as the application declares them; left out where the
   * markup draws none, as a chart's.
   */
  readonly columns?: string | undefined;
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
  /**
   * The address of the request a server draws the component for: the
   * component is given the request's URL, and its provider stands on it.
   */
  readonly request?: string | undefined;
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

/** What a sample may take from the module that holds its records. */
const RECORDS = [
  "archiveMachines",
  "machineCollection",
  "machines",
  "machinesApi",
] as const;

/** What a script takes nothing from: its comments and its quoted texts. */
const UNREAD = /\/\*[\s\S]*?\*\/|\/\/.*$|"[^"\n]*"/gm;

/** The parts a sample's markup places, which its script imports. */
const PLACED_PART = /<(DataViews(?:[A-Z]\w*)?|DataTableSettingsMenu)\b/g;

const indent = (text: string): string =>
  text
    .split("\n")
    .map((line) => (line === "" ? line : `  ${line}`))
    .join("\n");

/** One import line, or none where nothing is taken from the module. */
const spellImport = (names: readonly string[], from: string): string[] =>
  names.length === 0 ? [] : [`import { ${names.join(", ")} } from "${from}";`];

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
  request,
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
  const provider = [
    "const provider = createDataViewsProvider({",
    "  collection: machineCollection,",
    `  source: ${source},`,
    ...(acts ? ["  actions: createActionRunner,"] : []),
    ...(navigation === undefined ? [] : [`  navigation: ${navigation},`]),
    ...(request === undefined
      ? []
      : ["  navigation: createRequestNavigation({ url }),"]),
    ...(query === undefined
      ? []
      : [`  initialState: { query: ${JSON.stringify(query)} },`]),
    ...(facets === undefined
      ? []
      : [
          `  facets: [${facets.map((field) => JSON.stringify(field)).join(", ")}],`,
        ]),
    ...(store
      ? ["  views: createSavedViews(store),", "  persistor: store,"]
      : []),
    "});",
  ].join("\n");
  const built = [
    store ? VIEW_STORE : undefined,
    provider,
    prepare,
    declarations,
  ]
    .filter(Boolean)
    .join("\n");
  // The script imports what it names: a source of its own needs neither the
  // local rows nor what reads them.
  const read = built.replace(UNREAD, "");
  const taken = RECORDS.filter(
    (name) =>
      new RegExp(`(?<![\\w.])${name}\\b`).test(read) &&
      !(name === "machineCollection" && collection !== undefined),
  );
  const script = [
    "import {",
    ...[
      ...(built.includes("createArraySource(") ? ["createArraySource"] : []),
      "createDataViewsProvider",
      ...(request === undefined ? [] : ["createRequestNavigation"]),
      ...(store ? ["createSavedViews"] : []),
      ...(acts ? ["createActionRunner"] : []),
      ...core,
    ].map((name) => `  ${name},`),
    '} from "@canonical/dataviews-core";',
    ...(store
      ? spellImport(
          ["createIndexedDBViewStore"],
          "@canonical/dataviews-core/indexeddb",
        )
      : []),
    ...spellImport(imported, "@canonical/dataviews-svelte"),
    ...spellImport(
      [
        ...(columns === undefined ? [] : ["columns"]),
        ...(collection === undefined ? [] : ["machineCollection"]),
      ],
      "./columns.js",
    ),
    ...spellImport(taken, "./machines.js"),
    ...(imports === undefined ? [] : [imports]),
    "",
    ...(request === undefined
      ? [
          "// Built once, and kept out of $state: the parts observe it, which starts",
          "// its source and ports.",
        ]
      : [
          "const { url }: { url: string } = $props();",
          "",
          "// Built over the request, whose query it reads: a server runs no effect,",
          "// so nothing is observed.",
          "// svelte-ignore state_referenced_locally",
        ]),
    built,
  ].join("\n");
  const columnsModule = [
    "// columns.ts",
    ...(collection === undefined
      ? []
      : spellImport(["createCollection"], "@canonical/dataviews-core")),
    ...(columns === undefined
      ? []
      : spellImport(["createColumns"], "@canonical/dataviews-svelte")),
    collection === undefined
      ? 'import { machineCollection } from "./machines.js";'
      : `import type { Machine } from "./machines.js";\n\n${collection}`,
    ...(columns === undefined ? [] : ["", columns]),
  ].join("\n");
  const component = [
    "<!-- Machines.svelte -->",
    ...(request === undefined
      ? []
      : [
          `<!-- A server draws it for each request, as
render(Machines, { props: { url: request.url } }), here for
${request} -->`,
        ]),
    `<script lang="ts">
${indent(script)}
</script>

${markup}`,
  ].join("\n");
  return {
    consumerCode: [
      ...(columns === undefined && collection === undefined
        ? []
        : [columnsModule]),
      ...(files === undefined ? [] : [files]),
      component,
    ].join("\n\n"),
  };
}
