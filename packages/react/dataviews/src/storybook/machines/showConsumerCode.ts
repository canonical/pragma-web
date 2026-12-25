/**
 * A story's consumer code, as its "Show code" panel shows it: one component
 * an application could paste, wired the way an application wires one — the
 * collection declared at module scope, a provider built once over it, its
 * source and its ports, and the parts mounted. Nothing is wired in an
 * effect: the parts observe the provider, and that starts everything.
 * Story-only.
 */

type ConsumerCode = {
  /**
   * Named imports from `@canonical/dataviews-react`, beside the parts the
   * render and the declarations place, which are imported as well.
   */
  readonly parts: readonly string[];
  /** Functions from `@canonical/dataviews-core` the declarations use. */
  readonly core?: readonly string[] | undefined;
  /** Types from `@canonical/dataviews-core` the declarations use. */
  readonly coreTypes?: readonly string[] | undefined;
  /** Further import lines, in place of the machines module's default one. */
  readonly imports?: string | undefined;
  /** Module-level code: columns, custom children. */
  readonly declarations?: string | undefined;
  /** The source, as source text; the machines over a local array by default. */
  readonly source?: string | undefined;
  /** The query the provider starts on, as the canonical text its initial state carries. */
  readonly query?: string | undefined;
  /** Commands issued once the provider is built, as source text. */
  readonly prepare?: string | undefined;
  /** Give the provider the browser's store, as `views` and `persistor`. */
  readonly store?: boolean | undefined;
  /** Give the provider a navigation adapter, as source text. */
  readonly navigation?: string | undefined;
  /**
   * The address of the request a server renders the component for: the
   * component takes the request's URL, and its provider stands on it.
   */
  readonly request?: string | undefined;
  /** The fields whose facets the provider asks for. */
  readonly facets?: readonly string[] | undefined;
  /** React hooks the declarations use beyond `useState`. */
  readonly hooks?: readonly string[] | undefined;
  /** What the component renders, as JSX source text. */
  readonly render: string;
};

// Spelled relative to the `source:` line it follows; the provider block
// indents it into place.
const machineSource = `createArraySource({
  rows: machines,
  collection: machineCollection,
  searchFields: ["name", "owner"],
})`;

/** The application's store, declared once beside the collection. */
const viewStore = `// One store per collection, for as long as the application runs, serving
// the saved views and the viewer's arrangement alike. On a server
// \`globalThis.indexedDB\` is undefined and nothing reads it: the store is
// first read when the provider is first observed, in the browser.
const store = createIndexedDBViewStore({
  indexedDB: globalThis.indexedDB,
  database: "operations-console-views",
  collection: "machines",
  partition: null,
});`;

const indent = (text: string, depth: number): string =>
  text
    .split("\n")
    .map((line) => (line === "" ? line : `${" ".repeat(depth)}${line}`))
    .join("\n");

/** The provider, built once in state, with the commands issued once it is. */
const spellProviderState = ({
  source,
  query,
  prepare,
  store,
  navigation,
  request,
  facets,
}: Pick<
  ConsumerCode,
  "query" | "prepare" | "store" | "navigation" | "request" | "facets"
> & { readonly source: string }): string => {
  // A source that runs actions is named, so the runner can be built over it.
  const acts = source.includes("runAction:");
  const lead = acts ? `\n${indent(`const source = ${source};`, 4)}` : "";
  const commands = prepare === undefined ? "" : `\n${indent(prepare, 4)}`;
  const initialState =
    query === undefined
      ? []
      : [`initialState: { query: ${JSON.stringify(query)} },`];
  const config = [
    "collection: machineCollection,",
    ...(acts
      ? ["source,", "actions: createActionRunner,"]
      : [`source: ${source},`]),
    ...(navigation === undefined ? [] : [`navigation: ${navigation},`]),
    ...(request === undefined
      ? []
      : ["navigation: createRequestNavigation({ url }),"]),
    ...(store === true
      ? ["views: createSavedViews(store),", "persistor: store,"]
      : []),
    ...initialState,
    ...(facets === undefined
      ? []
      : [
          `facets: [${facets.map((field) => JSON.stringify(field)).join(", ")}],`,
        ]),
  ];
  const built = `createDataViewsProvider({
${config.map((line) => indent(line, 6)).join("\n")}
    })`;
  const note =
    request === undefined
      ? "// Built once: the parts observe it, which starts its source and ports."
      : "// Built over the request, whose query it reads; a server subscribes to nothing.";
  return prepare === undefined && !acts
    ? `  ${note}
  const [provider] = useState(() =>
    ${built},
  );`
    : `  ${note}
  const [provider] = useState(() => {${lead}
    const provider = ${built};${commands}
    return provider;
  });`;
};

/**
 * A connected part placed as an element, by the name it is imported under.
 * A type argument, as in `Partial<DataViewsMessages>`, follows a name.
 */
const PLACED_PART = /(?<!\w)<(DataViews[A-Z]\w*|DataTableSettingsMenu)\b/g;

/** The parts, then each part the text places that they do not name. */
const listImports = (parts: readonly string[], text: string): string[] => [
  ...new Set([
    ...parts,
    ...[...text.matchAll(PLACED_PART)].map(([, name = ""]) => name),
  ]),
];

/** The story parameters that show the consumer code for one story. */
export default function showConsumerCode({
  parts,
  core: coreFunctions = [],
  coreTypes = [],
  imports,
  declarations,
  source = machineSource,
  query,
  prepare,
  store = false,
  navigation,
  request,
  facets,
  hooks = [],
  render,
}: ConsumerCode) {
  const core = [
    ...(source.includes("createArraySource(") ? ["createArraySource"] : []),
    "createDataViewsProvider",
    ...(request === undefined ? [] : ["createRequestNavigation"]),
    ...(store ? ["createSavedViews"] : []),
    ...(source.includes("runAction:") ? ["createActionRunner"] : []),
    ...coreFunctions,
    ...coreTypes.map((name) => `type ${name}`),
  ];
  return {
    docs: {
      source: {
        language: "tsx",
        code: [
          `import {
${core.map((name) => `  ${name},`).join("\n")}
} from "@canonical/dataviews-core";${store ? `\nimport { createIndexedDBViewStore } from "@canonical/dataviews-core/indexeddb";` : ""}
import { ${listImports(parts, `${declarations ?? ""}\n${render}`).join(", ")} } from "@canonical/dataviews-react";
import { ${["useState", ...hooks].join(", ")} } from "react";
${imports ?? `import { machineCollection, machines } from "./machines.js";`}`,
          store ? viewStore : undefined,
          declarations,
          `${
            request === undefined
              ? ""
              : `// A server renders it for each request, as
// renderToString(<Machines url={request.url} />), here for
// ${request}
`
          }export function Machines(${request === undefined ? "" : "{ url }: { readonly url: string }"}) {
${spellProviderState({ source, query, prepare, store, navigation, request, facets })}
  return (
${indent(render, 4)}
  );
}`,
        ]
          .filter((block) => block !== undefined)
          .join("\n\n"),
      },
    },
  };
}
