/** One story's consumer code, as its "Show code" panel shows it. */
type ConsumerCode = {
  /** The names imported from the package's root, beside `createColumns`. */
  readonly names?: readonly string[] | undefined;
  /** Functions of `@canonical/dataviews-core` the page uses beside the two every page does. */
  readonly core?: readonly string[] | undefined;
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

/**
 * Spell a story's consumer code: what an application writes to get the page
 * the story shows, wired the way an application wires one. The collection is
 * declared at module scope, the provider is built once over it, and the
 * elements are registered by importing their entries. Story-only.
 *
 * @param code - The parts of the page the story shows.
 * @returns The story's `parameters`, which set its "Show code" text.
 */
export default function showCode({
  names = ["createColumns"],
  core = [],
  imports = [],
  elements,
  declarations,
  query,
  provider = DEFAULT_SOURCE,
  prepare,
  render,
}: ConsumerCode): {
  readonly docs: { readonly source: { readonly code: string } };
} {
  const lines = [
    `import { ${["createArraySource", "createDataViewsProvider", ...core].join(", ")} } from "@canonical/dataviews-core";`,
    ...(names.length === 0
      ? []
      : [`import { ${names.join(", ")} } from "@canonical/dataviews-lit";`]),
    // An element is registered, and its tag typed, by importing its entry.
    ...elements.map((name) => `import "@canonical/dataviews-lit/${name}";`),
    `import { html } from "lit";`,
    `import { machineCollection, machines } from "./machines.js";`,
    ...imports,
    "",
    ...(declarations === undefined ? [] : [declarations, ""]),
    "// Built once: the elements observe it, which starts its source.",
    "const provider = createDataViewsProvider({",
    "  collection: machineCollection,",
    `  ${provider}`,
    ...(query === undefined
      ? []
      : [`  initialState: { query: ${JSON.stringify(query)} },`]),
    "});",
    ...(prepare === undefined ? [] : [prepare]),
    "",
    `export const page = html\`${render}\`;`,
  ];
  return { docs: { source: { code: lines.join("\n") } } };
}
