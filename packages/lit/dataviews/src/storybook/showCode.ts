/** One story's consumer code, as its "Show code" panel shows it. */
type ConsumerCode = {
  /** The names imported from the package's root, beside `createColumns`. */
  readonly names?: readonly string[] | undefined;
  /**
   * What the page takes from `@canonical/dataviews-core` beside what every
   * page does: a function by its name, a type as `type DataViewsLabels`.
   */
  readonly core?: readonly string[] | undefined;
  /** What the page takes from `lit` beside `html`. */
  readonly lit?: readonly string[] | undefined;
  /** Whole import lines of the page's own, after the packages'. */
  readonly imports?: readonly string[] | undefined;
  /** The entries whose elements the page places. */
  readonly elements: readonly string[];
  /** Module-level code: the columns, an element of the application's own. */
  readonly declarations?: string | undefined;
  /** The query the provider starts on, as its initial state carries it. */
  readonly query?: string | undefined;
  /** What stands in the provider's configuration beside its collection. */
  readonly provider?: string | undefined;
  /** The provider's navigation adapter, as source text. */
  readonly navigation?: string | undefined;
  /** The fields whose facets the provider asks for. */
  readonly facets?: readonly string[] | undefined;
  /**
   * The address of the request a server draws the page for: the provider then
   * stands on the request, and the page is drawn as markup.
   */
  readonly request?: string | undefined;
  /** Commands issued once the provider is built. */
  readonly prepare?: string | undefined;
  /** What the page draws, as the source of a Lit template. */
  readonly render: string;
};

const DEFAULT_SOURCE = `source: createArraySource({
    rows: machines,
    collection: machineCollection,
    searchFields: ["name", "owner"],
  }),`;

/** What a page may take from the module that holds its records. */
const RECORDS = [
  "archiveMachines",
  "type Machine",
  "machineCollection",
  "machines",
  "machinesApi",
];

/** What a script takes nothing from: its comments and its quoted texts. */
const UNREAD = /\/\*[\s\S]*?\*\/|\/\/.*$|"[^"\n]*"/gm;

/** Those of the names that the code reads and does not declare itself. */
const listTaken = (names: readonly string[], code: string): string[] => {
  const read = code.replace(UNREAD, "");
  return names.filter((name) => {
    const spelled = name.replace("type ", "");
    return (
      // Not a member of something else, nor a step of an address.
      new RegExp(`(?<![\\w./])${spelled}\\b`).test(read) &&
      !new RegExp(`\\bconst ${spelled}\\b`).test(read)
    );
  });
};

/** One import line for each module something is taken from. */
const spellImport = (names: readonly string[], from: string): string[] =>
  names.length === 0 ? [] : [`import { ${names.join(", ")} } from "${from}";`];

const indent = (text: string): string => text.replace(/^(?=.)/gm, "  ");

/**
 * Spell a story's consumer code: what an application writes to get the page
 * the story shows, wired the way an application wires one. The collection is
 * declared at module scope, the provider is built once over it, and the
 * elements are registered by importing their entries. A page a server draws
 * builds its provider for each request. Story-only.
 *
 * @param code - The parts of the page the story shows.
 * @returns The story's `parameters`, which set its "Show code" text.
 */
export default function showCode({
  names = ["createColumns"],
  core = [],
  lit = [],
  imports = [],
  elements,
  declarations,
  query,
  provider = DEFAULT_SOURCE,
  navigation,
  facets,
  request,
  prepare,
  render,
}: ConsumerCode): {
  readonly docs: { readonly source: { readonly code: string } };
} {
  const built = [
    "const provider = createDataViewsProvider({",
    "  collection: machineCollection,",
    `  ${provider}`,
    ...(request === undefined
      ? []
      : ["  navigation: createRequestNavigation({ url }),"]),
    ...(navigation === undefined ? [] : [`  navigation: ${navigation},`]),
    ...(facets === undefined
      ? []
      : [
          `  facets: [${facets.map((name) => JSON.stringify(name)).join(", ")}],`,
        ]),
    ...(query === undefined
      ? []
      : [`  initialState: { query: ${JSON.stringify(query)} },`]),
    "});",
    ...(prepare === undefined ? [] : [prepare]),
  ].join("\n");
  const page =
    request === undefined
      ? `// Built once: the elements observe it, which starts its source.
${built}

export const page = html\`${render}\`;`
      : `// Called once, at start-up: each element then finds the root around it.
connectDataViews();

// The page's markup for one request, by its URL, here for
// ${request}
export function drawMachines(url: string): string {
${indent(built)}
  return collectResultSync(
    render(html\`${indent(indent(render)).trimStart()}\`),
  );
}`;
  const body = [declarations, page]
    .filter((block) => block !== undefined)
    .join("\n\n");
  const lines = [
    ...spellImport(
      [
        ...listTaken(["createArraySource"], body),
        "createDataViewsProvider",
        ...listTaken(["createRequestNavigation"], body),
        ...core,
      ],
      "@canonical/dataviews-core",
    ),
    ...spellImport(names, "@canonical/dataviews-lit"),
    // An element is registered, and its tag typed, by importing its entry.
    ...elements.map((name) => `import "@canonical/dataviews-lit/${name}";`),
    ...(request === undefined
      ? []
      : [
          `import { connectDataViews } from "@canonical/dataviews-lit/server";`,
          `import { render } from "@lit-labs/ssr";`,
          `import { collectResultSync } from "@lit-labs/ssr/lib/render-result.js";`,
        ]),
    ...spellImport(["html", ...lit], "lit"),
    ...spellImport(listTaken(RECORDS, body), "./machines.js"),
    ...imports,
    "",
    body,
  ];
  return { docs: { source: { code: lines.join("\n") } } };
}
