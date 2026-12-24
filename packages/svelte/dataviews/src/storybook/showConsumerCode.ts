/** What one story's code sample is spelled from. */
type ConsumerCode = {
  /** What the sample imports from the package, beside the parts it places. */
  readonly parts: readonly string[];
  /** The columns' module, as the application declares them. */
  readonly columns: string;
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
  /** The markup, as the application writes it. */
  readonly markup: string;
};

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
 * @param code - The sample's columns, provider set-up and markup.
 * @returns The story's `parameters`, with the sample as its source.
 */
export default function showConsumerCode({
  parts,
  columns,
  core = [],
  imports,
  navigation,
  declarations,
  query,
  prepare,
  markup,
}: ConsumerCode) {
  const placed = [...markup.matchAll(PLACED_PART)].map(([, name = ""]) => name);
  const imported = [...new Set([...parts, ...placed])]
    .filter((name) => name !== "createColumns")
    .sort();
  const provider = `const provider = createDataViewsProvider({
  collection: machineCollection,
  source: createArraySource({
    rows: machines,
    collection: machineCollection,
    searchFields: ["name", "owner"],
  }),${navigation === undefined ? "" : `\n  navigation: ${navigation},`}${query === undefined ? "" : `\n  initialState: { query: ${JSON.stringify(query)} },`}
});`;
  return {
    docs: {
      source: {
        language: "svelte",
        code: `// columns.ts
import { createColumns } from "@canonical/dataviews-svelte";
import { machineCollection } from "./machines.js";

${columns}

<!-- Machines.svelte -->
<script lang="ts">
  import {
${["createArraySource", "createDataViewsProvider", ...core].map((name) => `    ${name},`).join("\n")}
  } from "@canonical/dataviews-core";
  import { ${imported.join(", ")} } from "@canonical/dataviews-svelte";
  import { columns } from "./columns.js";
  import { machineCollection, machines } from "./machines.js";${imports === undefined ? "" : `\n${indent(imports)}`}

  // Built once, and kept out of $state: the parts observe it, which starts
  // its source and ports.
${indent([provider, prepare, declarations].filter(Boolean).join("\n"))}
</script>

${markup}`,
      },
    },
  };
}
